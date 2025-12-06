import { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Globe, ChevronDown } from 'lucide-react';
import { languages, type LanguageCode } from '../i18n';

export default function LanguageSelector() {
	const { i18n } = useTranslation();
	const [isOpen, setIsOpen] = useState(false);
	const dropdownRef = useRef<HTMLDivElement>(null);

	const currentLanguage =
		languages.find(lang => lang.code === i18n.language) || languages[0];

	useEffect(() => {
		const handleClickOutside = (event: MouseEvent) => {
			if (
				dropdownRef.current &&
				!dropdownRef.current.contains(event.target as Node)
			) {
				setIsOpen(false);
			}
		};

		document.addEventListener('mousedown', handleClickOutside);
		return () => document.removeEventListener('mousedown', handleClickOutside);
	}, []);

	const handleLanguageChange = (code: LanguageCode) => {
		i18n.changeLanguage(code);
		setIsOpen(false);
	};

	return (
		<div ref={dropdownRef} style={{ position: 'relative' }}>
			<button
				onClick={() => setIsOpen(!isOpen)}
				style={{
					display: 'flex',
					alignItems: 'center',
					gap: '6px',
					padding: '6px 10px',
					backgroundColor: 'rgba(255, 255, 255, 0.1)',
					border: '1px solid rgba(255, 255, 255, 0.2)',
					borderRadius: '6px',
					color: 'inherit',
					cursor: 'pointer',
					fontSize: '13px',
					transition: 'all 0.2s ease',
				}}
				onMouseEnter={e => {
					e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.2)';
				}}
				onMouseLeave={e => {
					e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
				}}
			>
				<Globe size={14} />
				<span>{currentLanguage.flag}</span>
				<span style={{ fontWeight: 500 }}>{currentLanguage.code.toUpperCase()}</span>
				<ChevronDown
					size={12}
					style={{
						transform: isOpen ? 'rotate(180deg)' : 'rotate(0)',
						transition: 'transform 0.2s ease',
					}}
				/>
			</button>

			{isOpen && (
				<div
					style={{
						position: 'absolute',
						top: '100%',
						right: 0,
						marginTop: '4px',
						backgroundColor: 'white',
						borderRadius: '8px',
						boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)',
						overflow: 'hidden',
						zIndex: 1000,
						minWidth: '140px',
					}}
				>
					{languages.map(lang => (
						<button
							key={lang.code}
							onClick={() => handleLanguageChange(lang.code)}
							style={{
								display: 'flex',
								alignItems: 'center',
								gap: '10px',
								width: '100%',
								padding: '10px 14px',
								border: 'none',
								backgroundColor:
									lang.code === currentLanguage.code
										? 'var(--olive-light, #e8f5e9)'
										: 'transparent',
								cursor: 'pointer',
								fontSize: '13px',
								textAlign: 'left',
								transition: 'background-color 0.15s ease',
								color: '#333',
							}}
							onMouseEnter={e => {
								if (lang.code !== currentLanguage.code) {
									e.currentTarget.style.backgroundColor = '#f5f5f5';
								}
							}}
							onMouseLeave={e => {
								if (lang.code !== currentLanguage.code) {
									e.currentTarget.style.backgroundColor = 'transparent';
								}
							}}
						>
							<span style={{ fontSize: '16px' }}>{lang.flag}</span>
							<span style={{ flex: 1 }}>{lang.name}</span>
							{lang.code === currentLanguage.code && (
								<span style={{ color: 'var(--olive-dark, #2e7d32)' }}>✓</span>
							)}
						</button>
					))}
				</div>
			)}
		</div>
	);
}
