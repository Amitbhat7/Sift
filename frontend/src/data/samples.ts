import type { InputType } from '../types';

export interface SampleCase {
  id: string;
  label: string;
  tag: string;
  inputType: InputType;
  senderClaim?: string;
  emailSubject?: string;
  emailHeaders?: string;
  content: string;
}

export const EDUCATIONAL_SAMPLES: SampleCase[] = [
  {
    id: 'sample-sbi-kyc',
    label: 'Fake Bank KYC SMS',
    tag: 'Sample Suspicious Case',
    inputType: 'sms',
    content:
      'Dear Customer, your SBI YONO account will be blocked within 2 hours due to pending PAN KYC. Update immediately at http://sbi-kyc-verify.top to avoid suspension.',
  },
  {
    id: 'sample-hinglish-kyc',
    label: 'Hinglish KYC Scam',
    tag: 'Bilingual Pattern',
    inputType: 'whatsapp',
    content:
      'Aapka SBI khata aaj raat band ho jayega! Turant apna K.Y.C update karwaye at http://sbi-kyc-help.xyz ya O.T.P verify kare.',
  },
  {
    id: 'sample-upi-deeplink',
    label: 'UPI Payment Deep Link',
    tag: 'QR / Payment Trap',
    inputType: 'url',
    senderClaim: 'PhonePe',
    content: 'upi://pay?pa=helpdesk-claim@okicici&pn=Cashback%20Desk&am=2500&cu=INR&tn=VerifyReward',
  },
  {
    id: 'sample-courier-url',
    label: 'Lookalike Courier URL',
    tag: 'Sample Suspicious URL',
    inputType: 'url',
    senderClaim: 'India Post',
    content: 'https://indiapost.co.in.parcel-redelivery-fee.xyz/track?pa=customs@ybl',
  },
  {
    id: 'sample-tax-email',
    label: 'Spoofed Tax Email + Headers',
    tag: 'Header Mismatch Demo',
    inputType: 'email',
    senderClaim: 'Income Tax Department',
    emailSubject: 'Urgent Tax Refund Rs. 18,450 Pending Verification',
    emailHeaders:
      'From: Income Tax Alert <alerts@incometax.gov.in>\nReply-To: claim-refund@gmail.com\nAuthentication-Results: mx.mail; spf=fail dkim=fail dmarc=fail',
    content:
      'Your tax refund of Rs. 18,450 expires today. Confirm your PAN and bank password at https://incometax-refund-portal.online/verify to claim.',
  },
  {
    id: 'sample-legit-alert',
    label: 'Official Bank Alert Pattern',
    tag: 'Sample Low-Risk Pattern',
    inputType: 'sms',
    content:
      'INR 1,250.00 debited from A/c XX4321 on 28-Nov-26 via UPI. Avl Bal INR 18,420.50. If not done by you, call 1800112211 or visit https://sbi.co.in. Do not share OTP with anyone.',
  },
];
