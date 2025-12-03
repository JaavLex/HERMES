import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

// Types for API responses
interface PersonnelInfo {
  id: string;
  firstName: string;
  lastName: string;
  rank: string;
  function: string;
  licenses: string[];
  weaponRestriction: boolean;
  medicalExemption: boolean;
  presence: boolean;
}

interface SquadMemberWithPersonnel {
  id: string;
  personnelId: string;
  isActingSquadLeader: boolean;
  personnel?: PersonnelInfo;
}

interface SquadWithMembers {
  id: string;
  name: string;
  order: number;
  squadLeaderId: string | null;
  squadLeaderActing: boolean;
  squadLeader?: PersonnelInfo;
  members: SquadMemberWithPersonnel[];
}

interface CommandSquadWithDetails {
  id: string;
  name: string;
  platoonLeaderId: string | null;
  helperIds: string[];
  platoonLeader?: PersonnelInfo;
  helpers: PersonnelInfo[];
  squads: SquadWithMembers[];
}

// Helper to get personnel details
async function getPersonnelById(id: string): Promise<PersonnelInfo | null> {
  const person = await prisma.personnel.findUnique({ where: { id } });
  if (!person) return null;
  return {
    id: person.id,
    firstName: person.firstName,
    lastName: person.lastName,
    rank: person.rank,
    function: person.function,
    licenses: JSON.parse(person.licenses || '[]'),
    weaponRestriction: person.weaponRestriction,
    medicalExemption: person.medicalExemption,
    presence: person.presence,
  };
}

// Get the full organigram (command squad with all squads and members)
router.get('/organigram', async (_req: Request, res: Response) => {
  try {
    // Get or create command squad
    let commandSquad = await prisma.commandSquad.findFirst({
      include: {
        squads: {
          include: {
            members: true,
          },
          orderBy: { order: 'asc' },
        },
      },
    });

    if (!commandSquad) {
      commandSquad = await prisma.commandSquad.create({
        data: { name: 'Command Squad' },
        include: {
          squads: {
            include: {
              members: true,
            },
            orderBy: { order: 'asc' },
          },
        },
      });
    }

    // Enrich with personnel details
    const helperIds: string[] = commandSquad.helperIds ? JSON.parse(commandSquad.helperIds) : [];
    const helpers: PersonnelInfo[] = [];
    for (const hid of helperIds) {
      const helper = await getPersonnelById(hid);
      if (helper) helpers.push(helper);
    }

    const result: CommandSquadWithDetails = {
      id: commandSquad.id,
      name: commandSquad.name,
      platoonLeaderId: commandSquad.platoonLeaderId,
      helperIds,
      platoonLeader: commandSquad.platoonLeaderId 
        ? (await getPersonnelById(commandSquad.platoonLeaderId)) || undefined 
        : undefined,
      helpers,
      squads: [],
    };

    for (const squad of commandSquad.squads) {
      const squadWithDetails: SquadWithMembers = {
        id: squad.id,
        name: squad.name,
        order: squad.order,
        squadLeaderId: squad.squadLeaderId,
        squadLeaderActing: squad.squadLeaderActing,
        squadLeader: squad.squadLeaderId 
          ? (await getPersonnelById(squad.squadLeaderId)) || undefined 
          : undefined,
        members: [],
      };

      for (const member of squad.members) {
        const memberWithDetails: SquadMemberWithPersonnel = {
          id: member.id,
          personnelId: member.personnelId,
          isActingSquadLeader: member.isActingSquadLeader,
          personnel: await getPersonnelById(member.personnelId) || undefined,
        };
        squadWithDetails.members.push(memberWithDetails);
      }

      result.squads.push(squadWithDetails);
    }

    res.json(result);
  } catch (error) {
    console.error('Error fetching organigram:', error);
    res.status(500).json({ error: 'Failed to fetch organigram' });
  }
});

// Update command squad (platoon leader and helpers)
router.put('/command-squad/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { platoonLeaderId, helperIds, name } = req.body;

    const updated = await prisma.commandSquad.update({
      where: { id },
      data: {
        name: name || undefined,
        platoonLeaderId: platoonLeaderId === '' ? null : platoonLeaderId,
        helperIds: helperIds ? JSON.stringify(helperIds) : undefined,
      },
    });

    res.json(updated);
  } catch (error) {
    console.error('Error updating command squad:', error);
    res.status(500).json({ error: 'Failed to update command squad' });
  }
});

// Create a new squad
router.post('/squads', async (req: Request, res: Response) => {
  try {
    const { name, commandSquadId } = req.body;

    // Get the highest order number
    const lastSquad = await prisma.squad.findFirst({
      where: { commandSquadId },
      orderBy: { order: 'desc' },
    });

    const newOrder = (lastSquad?.order ?? -1) + 1;

    const squad = await prisma.squad.create({
      data: {
        name,
        commandSquadId,
        order: newOrder,
      },
      include: {
        members: true,
      },
    });

    res.json(squad);
  } catch (error) {
    console.error('Error creating squad:', error);
    res.status(500).json({ error: 'Failed to create squad' });
  }
});

// Update a squad
router.put('/squads/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, squadLeaderId, squadLeaderActing, order } = req.body;

    const updated = await prisma.squad.update({
      where: { id },
      data: {
        name: name || undefined,
        squadLeaderId: squadLeaderId === '' ? null : squadLeaderId,
        squadLeaderActing: squadLeaderActing ?? false,
        order: order ?? undefined,
      },
    });

    res.json(updated);
  } catch (error) {
    console.error('Error updating squad:', error);
    res.status(500).json({ error: 'Failed to update squad' });
  }
});

// Delete a squad
router.delete('/squads/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    await prisma.squad.delete({
      where: { id },
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting squad:', error);
    res.status(500).json({ error: 'Failed to delete squad' });
  }
});

// Add member to squad
router.post('/squads/:squadId/members', async (req: Request, res: Response) => {
  try {
    const { squadId } = req.params;
    const { personnelId, isActingSquadLeader } = req.body;

    // Check if person is already assigned somewhere
    const existingMember = await prisma.squadMember.findUnique({
      where: { personnelId },
    });

    if (existingMember) {
      return res.status(400).json({ error: 'Personnel is already assigned to a squad' });
    }

    // Check if person is a squad leader or in command squad
    const commandSquad = await prisma.commandSquad.findFirst();
    if (commandSquad) {
      if (commandSquad.platoonLeaderId === personnelId || commandSquad.helperId === personnelId) {
        return res.status(400).json({ error: 'Personnel is assigned to command squad' });
      }
    }

    const squads = await prisma.squad.findMany();
    for (const squad of squads) {
      if (squad.squadLeaderId === personnelId) {
        return res.status(400).json({ error: 'Personnel is a squad leader' });
      }
    }

    const member = await prisma.squadMember.create({
      data: {
        personnelId,
        squadId,
        isActingSquadLeader: isActingSquadLeader ?? false,
      },
    });

    const personnel = await getPersonnelById(personnelId);

    res.json({
      ...member,
      personnel,
    });
  } catch (error) {
    console.error('Error adding squad member:', error);
    res.status(500).json({ error: 'Failed to add squad member' });
  }
});

// Update squad member
router.put('/squad-members/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { isActingSquadLeader } = req.body;

    const updated = await prisma.squadMember.update({
      where: { id },
      data: {
        isActingSquadLeader: isActingSquadLeader ?? false,
      },
    });

    res.json(updated);
  } catch (error) {
    console.error('Error updating squad member:', error);
    res.status(500).json({ error: 'Failed to update squad member' });
  }
});

// Remove member from squad
router.delete('/squad-members/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    await prisma.squadMember.delete({
      where: { id },
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Error removing squad member:', error);
    res.status(500).json({ error: 'Failed to remove squad member' });
  }
});

// Get available personnel (not assigned to any squad, present)
router.get('/available-personnel', async (_req: Request, res: Response) => {
  try {
    // Get all personnel who are present
    const allPersonnel = await prisma.personnel.findMany({
      where: { presence: true },
    });

    // Get command squad assignments
    const commandSquad = await prisma.commandSquad.findFirst();
    const commandAssignments = new Set<string>();
    if (commandSquad) {
      if (commandSquad.platoonLeaderId) commandAssignments.add(commandSquad.platoonLeaderId);
      const helperIds: string[] = commandSquad.helperIds ? JSON.parse(commandSquad.helperIds) : [];
      helperIds.forEach(id => commandAssignments.add(id));
    }

    // Get squad leader assignments
    const squads = await prisma.squad.findMany();
    const squadLeaderIds = new Set(squads.map(s => s.squadLeaderId).filter(Boolean) as string[]);

    // Get squad member assignments
    const members = await prisma.squadMember.findMany();
    const memberIds = new Set(members.map(m => m.personnelId));

    // Filter out assigned personnel
    const available = allPersonnel.filter(p => 
      !commandAssignments.has(p.id) && 
      !squadLeaderIds.has(p.id) && 
      !memberIds.has(p.id)
    );

    res.json(available.map(p => ({
      id: p.id,
      firstName: p.firstName,
      lastName: p.lastName,
      rank: p.rank,
      function: p.function,
      licenses: JSON.parse(p.licenses || '[]'),
      weaponRestriction: p.weaponRestriction,
      medicalExemption: p.medicalExemption,
      presence: p.presence,
    })));
  } catch (error) {
    console.error('Error fetching available personnel:', error);
    res.status(500).json({ error: 'Failed to fetch available personnel' });
  }
});

// Get all personnel with their assignment status
router.get('/personnel-status', async (_req: Request, res: Response) => {
  try {
    const allPersonnel = await prisma.personnel.findMany();
    
    // Get all assignments
    const commandSquad = await prisma.commandSquad.findFirst();
    const squads = await prisma.squad.findMany({ include: { members: true } });
    
    const personnelStatus = allPersonnel.map(p => {
      let assignment = 'unassigned';
      let squadName = '';
      let role = '';

      if (commandSquad) {
        if (commandSquad.platoonLeaderId === p.id) {
          assignment = 'command';
          squadName = 'Command Squad';
          role = 'Platoon Leader';
        } else {
          const helperIds: string[] = commandSquad.helperIds ? JSON.parse(commandSquad.helperIds) : [];
          if (helperIds.includes(p.id)) {
            assignment = 'command';
            squadName = 'Command Squad';
            role = 'Helper';
          }
        }
      }

      for (const squad of squads) {
        if (squad.squadLeaderId === p.id) {
          assignment = 'squad-leader';
          squadName = squad.name;
          role = 'Squad Leader';
        }
        const member = squad.members.find(m => m.personnelId === p.id);
        if (member) {
          assignment = 'member';
          squadName = squad.name;
          role = member.isActingSquadLeader ? 'Acting Squad Leader' : 'Member';
        }
      }

      return {
        id: p.id,
        firstName: p.firstName,
        lastName: p.lastName,
        rank: p.rank,
        function: p.function,
        licenses: JSON.parse(p.licenses || '[]'),
        weaponRestriction: p.weaponRestriction,
        medicalExemption: p.medicalExemption,
        presence: p.presence,
        assignment,
        squadName,
        role,
      };
    });

    res.json(personnelStatus);
  } catch (error) {
    console.error('Error fetching personnel status:', error);
    res.status(500).json({ error: 'Failed to fetch personnel status' });
  }
});

export default router;
