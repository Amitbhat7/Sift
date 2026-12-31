import { useState } from 'react';
import { ChevronDown, Link2, QrCode } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Alert,
  Badge,
  DescriptionList,
  Grid,
  Icon,
  Row,
  Stack,
  Table,
} from './ui';
import { CONTROLLED_SPRING, EXPAND_PANEL_TRANSITION } from '../motion/primitives';
import type { UrlFinding } from '../types';

function renderUrlDissection(url: UrlFinding) {
  if (!url.normalized_url || url.is_upi_deep_link) return null;
  let pathnameAndQuery = '';
  try {
    const parsed = new URL(url.normalized_url);
    pathnameAndQuery = `${parsed.pathname === '/' ? '' : parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    pathnameAndQuery = '';
  }

  const hostSuspicious =
    url.brand_domain_mismatch || Boolean(url.lookalike_brand) || url.unusual_tld || url.has_ip_host;
  const subSuspicious =
    url.suspicious_subdomains.length > 0 || Boolean(url.lookalike_brand && url.subdomain);
  const querySuspicious = url.suspicious_parameters.length > 0;

  return (
    <div className="ca-url-anatomy" aria-label="Dissected URL tokens">
      <span className="ca-url-chip ca-url-chip--scheme">{url.scheme || 'https'}://</span>
      {url.subdomain ? (
        <span className={`ca-url-chip ${subSuspicious ? 'ca-url-chip--decoy' : 'ca-url-chip--sub'}`}>
          {url.subdomain}.<small>sub</small>
        </span>
      ) : null}
      <span className={`ca-url-chip ${hostSuspicious ? 'ca-url-chip--danger-host' : 'ca-url-chip--host'}`}>
        {url.registered_domain || url.normalized_url}
        <small>true host</small>
      </span>
      {pathnameAndQuery ? (
        <span className={`ca-url-chip ${querySuspicious ? 'ca-url-chip--param' : 'ca-url-chip--path'}`}>
          {pathnameAndQuery}
        </span>
      ) : null}
    </div>
  );
}

function ExpandableUrlCard({
  url,
  defaultExpanded = false,
}: {
  url: UrlFinding;
  defaultExpanded?: boolean;
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const reduced = useReducedMotion();

  if (url.is_upi_deep_link && url.upi_details) {
    return (
      <div className="ca-upi-block">
        <Stack gap={4}>
          <Row between gap={2}>
            <Row gap={2}>
              <Icon icon={QrCode} size="md" />
              <span className="ui-strong">UPI Payment Deep Link Dissection</span>
            </Row>
            <Badge tone="warning">Outgoing Payment Request</Badge>
          </Row>
          <Alert tone="danger" title="PIN Authorizes Money Out">
            {url.upi_details.warnings.join(' ')}
          </Alert>
          <DescriptionList
            items={[
              {
                label: 'Payee VPA (pa)',
                value: <span className="ui-mono">{url.upi_details.payee_vpa || '—'}</span>,
              },
              {
                label: 'Payee Name (pn)',
                value: url.upi_details.payee_name || 'Not specified',
              },
              {
                label: 'Requested Amount (am)',
                value: url.upi_details.amount ? (
                  <span className="ui-strong ui-mono">
                    {url.upi_details.currency || 'INR'} {url.upi_details.amount}
                  </span>
                ) : (
                  'Open amount (victim sets amount)'
                ),
              },
              {
                label: 'Transaction Note (tn)',
                value: url.upi_details.transaction_note || 'None',
              },
            ]}
          />
        </Stack>
      </div>
    );
  }

  return (
    <motion.div
      layout={!reduced}
      transition={CONTROLLED_SPRING}
      className="ca-url-card"
    >
      <div className="ca-url-card-summary">
        <Stack gap={3}>
          <Row between gap={2}>
            <span className="ui-small ui-strong">Extracted Target (Do Not Open)</span>
            {url.is_valid ? (
              <Badge tone={url.uses_https ? 'success' : 'warning'}>
                {url.uses_https ? 'HTTPS' : 'HTTP (Unencrypted)'}
              </Badge>
            ) : (
              <Badge tone="danger">Invalid / Blocked URL</Badge>
            )}
          </Row>

          {url.is_valid ? (
            renderUrlDissection(url)
          ) : (
            <p className="ui-mono ui-small ca-wrap-anywhere">{url.raw_url}</p>
          )}

          {url.is_valid ? (
            <button
              type="button"
              className="ca-expand-inline-btn"
              aria-expanded={expanded}
              onClick={() => setExpanded((v) => !v)}
            >
              <span>
                {expanded ? 'Hide domain & redirect trace' : 'Expand domain, flags & redirect trace'}
              </span>
              <ChevronDown
                size={15}
                className={`ca-finding-chevron ${expanded ? 'ca-finding-chevron--open' : ''}`}
                aria-hidden="true"
              />
            </button>
          ) : (
            <p className="ui-small ui-error">{url.validation_error || 'Could not parse URL'}</p>
          )}
        </Stack>
      </div>

      <AnimatePresence initial={false}>
        {url.is_valid && expanded ? (
          <motion.div
            key="url-details"
            initial={reduced ? false : { height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={reduced ? undefined : { height: 0, opacity: 0 }}
            transition={EXPAND_PANEL_TRANSITION}
            style={{ overflow: 'hidden' }}
          >
            <div className="ca-url-card-details">
              <Stack gap={4}>
                <Table>
                  <thead>
                    <tr>
                      <th>Property</th>
                      <th>Observed Result</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Registered Domain</td>
                      <td className="ui-mono ca-wrap-anywhere">
                        {url.registered_domain || '—'}
                        {url.unusual_tld ? (
                          <>
                            {' '}
                            <Badge tone="warning">High-abuse TLD (.{url.suffix})</Badge>
                          </>
                        ) : null}
                      </td>
                    </tr>
                    <tr>
                      <td>Subdomain</td>
                      <td className="ui-mono ca-wrap-anywhere">{url.subdomain || 'None'}</td>
                    </tr>
                    <tr>
                      <td>Lookalike / Brand Match</td>
                      <td>
                        {url.lookalike_reason ? (
                          <span className="ui-error">{url.lookalike_reason}</span>
                        ) : url.brand_domain_mismatch ? (
                          <span className="ui-error">Domain does not match claimed organization</span>
                        ) : (
                          <span className="ui-muted">No brand lookalike mismatch flagged</span>
                        )}
                      </td>
                    </tr>
                    <tr>
                      <td>Structural Flags</td>
                      <td>
                        <Row gap={2}>
                          {url.is_shortener && <Badge tone="warning">URL Shortener</Badge>}
                          {url.has_ip_host && <Badge tone="danger">Raw IP Host</Badge>}
                          {url.has_at_symbol && <Badge tone="danger">@ Authority Trick</Badge>}
                          {(url.has_punycode || url.has_non_ascii_homograph) && (
                            <Badge tone="danger">Punycode / Homograph</Badge>
                          )}
                          {url.ssrf_blocked && <Badge tone="danger">Private/Reserved IP Blocked</Badge>}
                          {url.suspicious_parameters.map((param) => (
                            <Badge key={param} tone="warning">
                              Param: {param}
                            </Badge>
                          ))}
                          {!url.is_shortener &&
                            !url.has_ip_host &&
                            !url.has_at_symbol &&
                            !url.has_punycode &&
                            !url.has_non_ascii_homograph &&
                            !url.ssrf_blocked &&
                            url.suspicious_parameters.length === 0 && (
                              <span className="ui-muted">No structural obfuscation flags</span>
                            )}
                        </Row>
                      </td>
                    </tr>
                    <tr>
                      <td>Redirect Inspection</td>
                      <td className="ui-mono ca-wrap-anywhere">
                        {url.ssrf_blocked ? (
                          <span className="ui-error">Blocked by SSRF guard ({url.ssrf_reason})</span>
                        ) : url.redirect_chain.length > 1 ? (
                          <span>{url.redirect_chain.join(' -> ')}</span>
                        ) : (
                          <span>Status: {url.redirect_check_status}</span>
                        )}
                      </td>
                    </tr>
                  </tbody>
                </Table>

                {url.threat_intel.length > 0 && (
                  <Stack gap={2}>
                    <h4 className="ui-small ui-strong">External Reputation Lookups</h4>
                    <Grid min="16rem">
                      {url.threat_intel.map((ti) => (
                        <DescriptionList
                          key={ti.provider}
                          items={[
                            {
                              label: ti.provider,
                              value: (
                                <Stack gap={1}>
                                  <Badge
                                    tone={
                                      ti.status === 'malicious'
                                        ? 'danger'
                                        : ti.status === 'suspicious'
                                        ? 'warning'
                                        : ti.status === 'clean'
                                        ? 'success'
                                        : 'neutral'
                                    }
                                  >
                                    {ti.status.toUpperCase()}
                                  </Badge>
                                  <span className="ui-small ui-muted">{ti.detail}</span>
                                </Stack>
                              ),
                            },
                          ]}
                        />
                      ))}
                    </Grid>
                  </Stack>
                )}
              </Stack>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.div>
  );
}

export function UrlInspectionPanel({
  urls,
  defaultExpandFirst = false,
}: {
  urls: UrlFinding[];
  defaultExpandFirst?: boolean;
}) {
  if (!urls || urls.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="url-inspection-heading" className="ca-section-rule">
      <Stack gap={4}>
        <Row between gap={3}>
          <Row gap={2}>
            <Icon icon={Link2} size="md" />
            <h3 id="url-inspection-heading" className="ui-heading">
              URL &amp; Payment Link Forensics ({urls.length}{' '}
              {urls.length === 1 ? 'target' : 'targets'})
            </h3>
          </Row>
          <span className="ui-small ui-muted">Passive inspection only — links are never opened</span>
        </Row>

        <Stack gap={4}>
          {urls.map((url, idx) => (
            <ExpandableUrlCard
              key={`${url.raw_url}-${idx}`}
              url={url}
              defaultExpanded={defaultExpandFirst && idx === 0}
            />
          ))}
        </Stack>
      </Stack>
    </section>
  );
}
