import { AlertTriangle, CheckCircle2, HelpCircle, ShieldAlert, ShieldCheck } from 'lucide-react';
import { Badge, type Tone } from './ui';
import type { EvidenceStrength, RiskCategory, VerificationStatus } from '../types';

const RISK_META: Record<
  RiskCategory,
  { tone: Tone; label: string; Icon: typeof ShieldAlert }
> = {
  HIGH_RISK: { tone: 'danger', label: 'HIGH RISK', Icon: ShieldAlert },
  MEDIUM_RISK: { tone: 'warning', label: 'MEDIUM RISK', Icon: AlertTriangle },
  LOW_RISK: { tone: 'success', label: 'LOW RISK', Icon: ShieldCheck },
  INSUFFICIENT_EVIDENCE: {
    tone: 'neutral',
    label: 'INSUFFICIENT EVIDENCE',
    Icon: HelpCircle,
  },
};

export function RiskBadge({ category }: { category: RiskCategory }) {
  const meta = RISK_META[category] ?? RISK_META.INSUFFICIENT_EVIDENCE;
  const BadgeIcon = meta.Icon;
  return (
    <Badge tone={meta.tone}>
      <BadgeIcon size={13} strokeWidth={2} aria-hidden="true" />
      <span>{meta.label}</span>
    </Badge>
  );
}

export function EvidenceStrengthBadge({ strength }: { strength: EvidenceStrength }) {
  const tone: Tone =
    strength === 'STRONG' ? 'info' : strength === 'MODERATE' ? 'neutral' : 'warning';
  return <Badge tone={tone}>Evidence: {strength}</Badge>;
}

export function VerificationStatusLabel({ status }: { status: VerificationStatus }) {
  const map: Record<
    VerificationStatus,
    { text: string; tone: Tone; Icon: typeof CheckCircle2 }
  > = {
    OBSERVED_MISMATCH: {
      text: 'Observed Domain / Identity Mismatch',
      tone: 'danger',
      Icon: AlertTriangle,
    },
    SUSPECTED_IMPERSONATION: {
      text: 'Suspected Impersonation',
      tone: 'danger',
      Icon: ShieldAlert,
    },
    OFFICIAL_DOMAIN_MATCH_UNVERIFIED_SENDER: {
      text: 'Official Domain Observed (Sender Unverified)',
      tone: 'success',
      Icon: CheckCircle2,
    },
    NO_DESTINATION_FOUND: {
      text: 'No Destination Link Found',
      tone: 'neutral',
      Icon: HelpCircle,
    },
    UNVERIFIED: {
      text: 'Destination Unverified',
      tone: 'warning',
      Icon: HelpCircle,
    },
  };
  const item = map[status] ?? map.UNVERIFIED;
  const StatusIcon = item.Icon;
  return (
    <Badge tone={item.tone}>
      <StatusIcon size={13} strokeWidth={2} aria-hidden="true" />
      <span>{item.text}</span>
    </Badge>
  );
}
