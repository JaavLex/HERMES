import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldCheck, Copy } from 'lucide-react';
import { useMemberVault } from '../contexts/MemberVaultContext';
import { setupEscrow } from '../utils/escrowApi';

/**
 * Operator-facing widget for setting up Shamir-escrow recovery on the
 * caller's account. Generates T-of-N shards client-side and renders
 * them once for the user to print, copy, and distribute physically to
 * trusted custodians. The shards are NEVER persisted by HERMES — once
 * the user dismisses this panel the only copies are with the
 * custodians.
 *
 * The user's already-unlocked private key is read from MemberVaultContext
 * (so this panel is only useful on a session where the vault has been
 * unlocked at login).
 */
export default function VaultEscrowPanel() {
	const { t } = useTranslation();
	const vault = useMemberVault();
	const [threshold, setThreshold] = useState(3);
	const [shardCount, setShardCount] = useState(5);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [shards, setShards] = useState<string[] | null>(null);

	const canRun = !!vault.privateKey;

	const handleSetup = async () => {
		if (!vault.privateKey) {
			setError(t('escrow.unlockFirst'));
			return;
		}
		setBusy(true);
		setError(null);
		setShards(null);
		try {
			const { shards: out } = await setupEscrow(
				vault.privateKey,
				threshold,
				shardCount,
			);
			setShards(out);
		} catch (e) {
			setError((e as Error).message);
		} finally {
			setBusy(false);
		}
	};

	const copyAll = () => {
		if (!shards) return;
		const text = shards
			.map((s, i) => `Shard ${i + 1} of ${shards.length}: ${s}`)
			.join('\n');
		navigator.clipboard.writeText(text).catch(() => {});
	};

	return (
		<div className="escrow-panel">
			<div className="escrow-panel__head">
				<ShieldCheck size={16} />
				<span>{t('escrow.title')}</span>
			</div>
			<p className="escrow-panel__lede">{t('escrow.lede')}</p>

			{!shards && (
				<>
					<div className="escrow-panel__params">
						<label>
							<span>{t('escrow.threshold')}</span>
							<input
								type="number"
								min={2}
								max={Math.min(8, shardCount)}
								value={threshold}
								onChange={e =>
									setThreshold(Math.max(2, parseInt(e.target.value) || 2))
								}
							/>
						</label>
						<label>
							<span>{t('escrow.shardCount')}</span>
							<input
								type="number"
								min={threshold}
								max={16}
								value={shardCount}
								onChange={e =>
									setShardCount(
										Math.max(threshold, parseInt(e.target.value) || threshold),
									)
								}
							/>
						</label>
					</div>
					{error && <div className="escrow-panel__error">{error}</div>}
					<button
						onClick={handleSetup}
						disabled={busy || !canRun}
						className="escrow-panel__btn"
					>
						{busy ? t('escrow.inProgress') : t('escrow.action')}
					</button>
				</>
			)}

			{shards && (
				<div>
					<p className="escrow-panel__warn">
						{t('escrow.shownOnce', { count: shards.length, threshold })}
					</p>
					<ol className="escrow-panel__shards">
						{shards.map((s, i) => (
							<li key={i}>
								<span className="escrow-panel__shard-no">{i + 1}.</span>
								<code>{s}</code>
							</li>
						))}
					</ol>
					<button onClick={copyAll} className="escrow-panel__btn-secondary">
						<Copy size={14} /> {t('escrow.copyAll')}
					</button>
					<button
						onClick={() => setShards(null)}
						className="escrow-panel__btn"
						style={{ marginLeft: 8 }}
					>
						{t('escrow.done')}
					</button>
				</div>
			)}
		</div>
	);
}
