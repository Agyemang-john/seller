'use client';

/**
 * How shoppers may pay for this product, at the seller's choice
 * (backend: Product.payment_option / deposit_percent, order/payment_split.py):
 *   full     pay in full online (default)
 *   cod      pay on delivery allowed
 *   deposit  30 / 50 / 70% online, the rest on delivery — paid plans only
 */

import React from 'react';
import Link from 'next/link';
import useSWR from 'swr';
import { Alert, Box, Chip, Stack, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import { fetcher } from '@/components/dashboard/DashboardUI';

const OPTIONS = [
  { value: 'full', title: 'Pay in full online', text: 'Shoppers pay the whole price by card or MoMo when they order.' },
  { value: 'cod', title: 'Pay on delivery', text: 'Shoppers may also pay in cash when the order arrives.' },
  { value: 'deposit', title: 'Deposit, rest on delivery', text: 'Shoppers pay part now online and the rest in cash on delivery.', paid: true },
];
const PERCENTS = [30, 50, 70];

export default function PaymentSection({ formData, setField, formErrors }) {
  const { data: plan } = useSWR('/api/v1/vendor/plan/', fetcher, { revalidateOnFocus: false });
  const canDeposit = !!plan?.can_take_deposits;
  const option = formData.payment_option || 'full';
  const price = parseFloat(formData.price) || 0;

  const choose = (value) => {
    if (value === 'deposit' && !canDeposit) return;
    setField('payment_option', value);
    if (value === 'deposit' && !PERCENTS.includes(Number(formData.deposit_percent))) setField('deposit_percent', 50);
  };

  return (
    <Box>
      <Stack spacing={1.25} role="radiogroup" aria-label="How shoppers pay">
        {OPTIONS.map((o) => {
          const locked = o.paid && !canDeposit;
          const on = option === o.value;
          return (
            <Box key={o.value} component="button" type="button" role="radio" aria-checked={on}
                 onClick={() => choose(o.value)} disabled={locked}
                 sx={{
                   textAlign: 'left', width: '100%', p: 1.75, borderRadius: '12px', cursor: locked ? 'not-allowed' : 'pointer',
                   font: 'inherit', bgcolor: on ? 'action.selected' : 'background.paper',
                   border: (t) => `${on ? 2 : 1}px solid ${on ? t.palette.text.primary : t.palette.divider}`,
                   m: on ? 0 : '1px', opacity: locked ? 0.65 : 1,
                   '&:focus-visible': { outline: '3px solid #2563eb', outlineOffset: 2 },
                 }}>
              <Stack direction="row" spacing={1} alignItems="center">
                <Typography sx={{ fontWeight: 700, fontSize: 15 }}>{o.title}</Typography>
                {o.paid && (
                  <Chip size="small" icon={locked ? <LockOutlinedIcon sx={{ fontSize: 14 }} /> : undefined}
                        label="Paid plans" sx={{ height: 22, fontSize: 12 }} />
                )}
              </Stack>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>{o.text}</Typography>
            </Box>
          );
        })}
      </Stack>

      {option === 'deposit' && canDeposit && (
        <Box sx={{ mt: 2 }}>
          <Typography sx={{ fontWeight: 700, fontSize: 14, mb: 1 }}>Deposit paid online</Typography>
          <ToggleButtonGroup exclusive value={Number(formData.deposit_percent) || null}
                             onChange={(_, v) => v && setField('deposit_percent', v)} aria-label="Deposit">
            {PERCENTS.map((p) => (
              <ToggleButton key={p} value={p} sx={{ px: 2.5, fontWeight: 700, textTransform: 'none' }}>{p}%</ToggleButton>
            ))}
          </ToggleButtonGroup>
          {price > 0 && Number(formData.deposit_percent) > 0 && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              At GHS {price.toFixed(2)}: GHS {(price * formData.deposit_percent / 100).toFixed(2)} now,
              GHS {(price * (100 - formData.deposit_percent) / 100).toFixed(2)} plus delivery on delivery.
            </Typography>
          )}
          <Alert severity="info" sx={{ mt: 1.5 }}>
            If the shopper cancels before you ship, the deposit is refunded. If they refuse the parcel at the door,
            you keep the delivery cost from the deposit and the rest is refunded.
          </Alert>
        </Box>
      )}

      {!canDeposit && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
          Want a deposit before you ship? <Link href="/subscribe">Upgrade your plan</Link> to ask for 30%, 50% or 70% upfront.
        </Typography>
      )}
      {(formErrors.payment_option || formErrors.deposit_percent) && (
        <Alert severity="error" sx={{ mt: 1.5 }}>{formErrors.payment_option || formErrors.deposit_percent}</Alert>
      )}
    </Box>
  );
}
