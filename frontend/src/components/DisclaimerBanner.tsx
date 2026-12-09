import { Alert } from './ui';

export function DisclaimerBanner({ text }: { text?: string }) {
  return (
    <Alert tone="info" title="Scope & Safety Notice">
      {text ||
        'Sift provides explainable automated security guidance based on observed message and URL indicators. A low-risk assessment does not guarantee that a message, sender, or website is legitimate or safe. Never enter OTPs, UPI PINs, or passwords on unverified links.'}
    </Alert>
  );
}
