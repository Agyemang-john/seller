'use client';

/**
 * The ways shoppers may pay for this product. The seller ticks one or more and
 * the shopper picks at checkout (backend: Product.accepts_full / accepts_cod /
 * deposit_percent, order/payment_split.py). Part payment is for paid plans.
 */

import React from 'react';
import Link from 'next/link';
import useSWR from 'swr';
import { Alert, Box, Checkbox, Chip, Stack, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import { fetcher } from '@/components/dashboard/DashboardUI';

const PERCENTS = [30, 50, 70];
const money = (v) => `GHS ${Number(v || 0).toFixed(2)}`;

function Option({ checked, onChange, title, text, badge, locked, children }) {
  return (
    <Box sx={{
      borderRadius: '12px', border: (t) => `${checked ? 2 : 1}px solid ${checked ? t.palette.text.primary : t.palette.divider}`,
      m: checked ? 0 : '1px', bgcolor: checked ? 'action.selected' : 'background.paper', opacity: locked ? 0.65 : 1,
    }}>
      <Box component="label" sx={{ display: 'flex', gap: 1, alignItems: 'flex-start', p: 1.5, cursor: locked ? 'not-allowed' : 'pointer' }}>
        <Checkbox checked={checked} disabled={locked} onChange={(e) => onChange(e.target.checked)}
                  sx={{ p: 0.5, mt: -0.25, '&.Mui-checked': { color: 'text.primary' } }} />
        <Box sx={{ minWidth: 0 }}>
          <Stack direction="row" spacing={1} alignItems="center">
            <Typography sx={{ fontWeight: 700, fontSize: 15 }}>{title}</Typography>
            {badge}
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>{text}</Typography>
        </Box>
      </Box>
      {children}
    </Box>
  );
}

export default function PaymentSection({ formData, setField, formErrors }) {
  const { data: plan } = useSWR('/api/v1/vendor/plan/', fetcher, { revalidateOnFocus: false });
  const canPart = !!plan?.can_take_deposits;
  const full = formData.accepts_full !== false;
  const cod = !!formData.accepts_cod;
  const percent = Number(formData.deposit_percent) || 0;
  const part = percent > 0;
  const price = parseFloat(formData.price) || 0;
  const none = !full && !cod && !part;
  // A plan that lapsed keeps what it set but can't add or change part payment.
  const partLocked = !canPart && !part;

  return (
    <Box>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        Tick every way you accept. Shoppers choose one of them at checkout.
      </Typography>
      <Stack spacing={1.25}>
        <Option checked={full} onChange={(v) => setField('accepts_full', v)}
                title="Pay in full online" text="The whole price by card or MoMo when they order." />
        <Option checked={cod} onChange={(v) => setField('accepts_cod', v)}
                title="Pay on delivery" text="Cash to the rider when the order arrives." />
        <Option checked={part} locked={partLocked}
                onChange={(v) => setField('deposit_percent', v ? 50 : 0)}
                title="Part payment" text="Part of the price online now, the rest in cash on delivery."
                badge={<Chip size="small" label="Paid plans" sx={{ height: 22, fontSize: 12 }}
                             icon={partLocked ? <LockOutlinedIcon sx={{ fontSize: 14 }} /> : undefined} />}>
          {part && (
            <Box sx={{ px: 1.5, pb: 1.5, pl: { xs: 1.5, sm: 6 } }}>
              <ToggleButtonGroup exclusive size="small" value={percent} disabled={!canPart}
                                 onChange={(_, v) => v && setField('deposit_percent', v)} aria-label="Paid now">
                {PERCENTS.map((p) => (
                  <ToggleButton key={p} value={p} sx={{ px: 2, fontWeight: 700, textTransform: 'none' }}>{p}% now</ToggleButton>
                ))}
              </ToggleButtonGroup>
              {price > 0 && (
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  At {money(price)}: {money(price * percent / 100)} now, {money(price * (100 - percent) / 100)} plus
                  delivery on delivery.
                </Typography>
              )}
            </Box>
          )}
        </Option>
      </Stack>

      {cod && part && (
        <Alert severity="info" sx={{ mt: 1.5 }}>
          With pay on delivery ticked too, shoppers can choose to pay nothing upfront. Untick it if you want part
          payment to be required.
        </Alert>
      )}
      {part && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
          If the shopper cancels before you ship, what they paid is refunded. If they refuse the parcel at the door,
          you keep the delivery cost from it and the rest is refunded.
        </Typography>
      )}
      {partLocked && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
          Want part of the price before you ship? <Link href="/subscribe">Upgrade your plan</Link> to offer part payment.
        </Typography>
      )}
      {(none || formErrors.accepts_full || formErrors.accepts_cod || formErrors.deposit_percent) && (
        <Alert severity="error" sx={{ mt: 1.5 }}>
          {formErrors.accepts_full || formErrors.accepts_cod || formErrors.deposit_percent
            || 'Choose at least one way customers can pay.'}
        </Alert>
      )}
    </Box>
  );
}
