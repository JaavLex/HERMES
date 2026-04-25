import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import logoSrc from '../assets/logo.svg';
import { APP_VERSION } from '../version';

interface SplashScreenProps {
	onComplete: () => void;
}

export function SplashScreen({ onComplete }: SplashScreenProps) {
	const { t } = useTranslation();
	const [fadeOut, setFadeOut] = useState(false);

	useEffect(() => {
		const timer = setTimeout(() => {
			setFadeOut(true);
			setTimeout(onComplete, 320);
		}, 1400);
		return () => clearTimeout(timer);
	}, [onComplete]);

	return (
		<div className={`hermes-splash ${fadeOut ? 'is-leaving' : ''}`}>
			<div className="hermes-splash__inner">
				<img src={logoSrc} alt="" className="hermes-splash__logo" aria-hidden />
				<h1 className="hermes-splash__wordmark">{t('app.name')}</h1>
				<p className="hermes-splash__sub">{t('app.tagline')}</p>
				<div className="hermes-splash__bar" aria-hidden>
					<span />
				</div>
			</div>
			<div className="hermes-splash__foot">{APP_VERSION}</div>
		</div>
	);
}
