#!/bin/bash
# Quick database exploration commands

echo "=== Database Statistics ==="
heroku pg:info -a hermes

echo -e "\n=== Active Connections ==="
heroku pg:ps -a hermes

echo -e "\n=== Table Sizes ==="
heroku pg:psql -a hermes -c "\dt+"

echo -e "\n=== Quick Counts ==="
heroku pg:psql -a hermes -c "
SELECT 
  'Users' as table_name, COUNT(*) as count FROM \"User\"
UNION ALL
SELECT 'Platoons', COUNT(*) FROM \"Platoon\"
UNION ALL
SELECT 'Personnel', COUNT(*) FROM \"Personnel\"
UNION ALL
SELECT 'Vehicles', COUNT(*) FROM \"Vehicle\"
UNION ALL
SELECT 'Routes', COUNT(*) FROM \"Route\"
UNION ALL
SELECT 'Convoys', COUNT(*) FROM \"ConvoyItinerary\"
UNION ALL
SELECT 'MapPoints', COUNT(*) FROM \"MapPoint\"
UNION ALL
SELECT 'Orders', COUNT(*) FROM \"LogisticalOrder\";
"
