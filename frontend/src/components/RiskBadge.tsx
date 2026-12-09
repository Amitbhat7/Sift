import { Badge, type Tone } from './ui';
import type { EvidenceStrength, RiskCategory, VerificationStatus } from '../types';

const RISK_META: Record<RiskCategory, { tone: Tone; label: string }> = {
  HIGH_RISK: { tone: 'danger', label: 'HIGH RISK' },
  MEDIUM_RISK: { tone: 'warning', label: 'MEDIUM RISK' },
  LOW_RISK: { tone: 'success', label: 'LOW RISK' },
  INSUFFICIENT_EVIDENCE: { tone: 'neutral', label: 'INSUFFICIENT EVIDENCE' },
};

export function RiskBadge({ category }: { category: RiskCategory }) {
  const meta = RISK_META[category] ?? RISK_META.INSUFFICIENT_EVIDENCE;
  return (
    <Badge tone={meta.tone} dot pill>
      {meta.label}
    </Badge>
  );
}

export function EvidenceStrengthBadge({ strength }: { strength: EvidenceStrength }) {
  const tone: Tone = strength === 'STRONG' ? 'info' : strength === 'MODERATE' ? 'neutral' : 'warning';
  return (
    <Badge tone={tone} pill>
      Evidence Strength: {strength}
    </Badge>
  );
}

export function VerificationStatusLabel({ status }: { status: VerificationStatus }) {
  const map: Record<VerificationStatus, { text: string; tone: Tone }> = {
    OBSERVED_MISMATCH: { text: 'Observed Domain / Identity Mismatch', tone: 'danger' },
    SUSPECTED_IMPERSONATION: { text: 'Suspected Impersonation', tone: 'danger' },
    OFFICIAL_DOMAIN_MATCH_UNVERIFIED_SENDER: {
      text: 'Official Domain Observed (Sender Unverified)',
      tone: 'success',
    },
    NO_DESTINATION_FOUND: { text: 'No Destination Link Found', tone: 'neutral' },
    UNVERIFIED: { text: 'Destination Unverified', tone: 'warning' },
  };
  const item = map[status] ?? map.UNVERIFIED;
  return <Badge tone={item.tone}>{item.text}</Badge>;
}
