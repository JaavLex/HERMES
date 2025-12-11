import { useEffect, useState } from 'react';
import logoSrc from '../assets/logo.svg';

interface SplashScreenProps {
	onComplete: () => void;
}

export function SplashScreen({ onComplete }: SplashScreenProps) {
	const [fadeOut, setFadeOut] = useState(false);

	useEffect(() => {
		const timer = setTimeout(() => {
			setFadeOut(true);
			setTimeout(onComplete, 500); // Wait for fade animation
		}, 2000);

		return () => clearTimeout(timer);
	}, [onComplete]);

	return (
		<div
			style={{
				position: 'fixed',
				top: 0,
				left: 0,
				width: '100%',
				height: '100vh',
				background: 'linear-gradient(135deg, #4a5f4a 0%, #6b7c5e 100%)',
				display: 'flex',
				flexDirection: 'column',
				alignItems: 'center',
				justifyContent: 'center',
				zIndex: 9999,
				opacity: fadeOut ? 0 : 1,
				transition: 'opacity 0.5s ease-out',
			}}
		>
			{/* HERMES Logo Image */}
			<img
				src={logoSrc}
				alt="HERMES Logo"
				style={{
					width: '120px',
					height: '120px',
					marginBottom: '24px',
					filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.3))',
				}}
			/>

			{/* HERMES Logo/Text */}
			<div
				style={{
					fontSize: '72px',
					fontWeight: 'bold',
					color: '#fff',
					marginBottom: '20px',
					letterSpacing: '8px',
					textShadow: '0 4px 8px rgba(0,0,0,0.3)',
				}}
			>
				HERMES
			</div>

			{/* Subtitle */}
			<div
				style={{
					fontSize: '18px',
					color: 'rgba(255,255,255,0.9)',
					fontStyle: 'italic',
					marginBottom: '40px',
				}}
			>
				Readiness isn't paperwork
			</div>

			{/* Loading indicator */}
			<div
				style={{
					width: '60px',
					height: '60px',
					border: '4px solid rgba(255,255,255,0.3)',
					borderTop: '4px solid #fff',
					borderRadius: '50%',
					animation: 'spin 1s linear infinite',
				}}
			/>

			<style>{`
				@keyframes spin {
					0% { transform: rotate(0deg); }
					100% { transform: rotate(360deg); }
				}
			`}</style>
		</div>
	);
}
