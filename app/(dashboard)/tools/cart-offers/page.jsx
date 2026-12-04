'use client';

/**
 * Cart offers (backend tools/cart_offers.py): a special discount for shoppers who have the store's
 * products in their cart. Each shopper gets a personal coupon that applies by itself at checkout.
 * Shoppers are counted, never named.
 */

import { useEffect, useMemo, useState } from 'react';
import useSWR from 'swr';
import {
  Alert, Avatar, Box, Button, Checkbox, Chip, CircularProgress, FormControlLabel, MenuItem, Stack, TextField, Typography,
} from '@mui/material';
import SendOutlinedIcon from '@mui/icons-material/SendOutlined';
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined';
import PageContainer from '@/components/PageContainer';
import ToolGate, { apiError } from '@/components/tools/ToolGate';
import { fetcher } from '@/components/dashboard/DashboardUI';
import { fieldSx } from '@/components/products/form/fields';
import { createAxiosClient } from '@/utils/clientFetch';

const PERCENTS = [5, 10, 15, 20];
const STATUS = { queued: 'Queued', sending: 'Sending…', sent: 'Sent', failed: 'Failed' };
const plural = (n, one, many = `${one}s`) => `${Number(n || 0).toLocaleString()} ${n === 1 ? one : many}`;
const money = (v) => `GHS ${Number(v || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const box = { p: { xs: 2, sm: 2.5 }, borderRadius: '16px', border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper' };

function Stat({ value, label }) {
  return (
    <Box sx={{ ...box, flex: 1, minWidth: 150 }}>
      <Typography sx={{ fontSize: 28, fontWeight: 800, lineHeight: 1.1 }}>{Number(value || 0).toLocaleString()}</Typography>
      <Typography variant="body2" color="text.secondary">{label}</Typography>
    </Box>
  );
}

function Compose({ data, selected, setSelected, onSent }) {
  const client = useMemo(() => createAxiosClient(), []);
  const limits = data.limits || {};
  const [percent, setPercent] = useState(10);
  const [days, setDays] = useState(limits.default_days || 3);
  const [note, setNote] = useState('');
  const [withSms, setWithSms] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');

  const products = data.products || [];
  const allChosen = selected.length === 0;
  const isChosen = (id) => allChosen || selected.includes(id);
  const toggle = (id) => {
    const current = allChosen ? products.map((p) => p.id) : selected;
    const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
    // Every product ticked = "all" (an empty list), so new carts are included too.
    setSelected(next.length === products.length ? [] : next.length ? next : [-1]);
  };
  const noneChosen = selected.length === 1 && selected[0] === -1;
  const people = noneChosen ? 0 : data.selected_shoppers || 0;
  const smsLeft = Math.max((data.sms_allowance || 0) - (data.sms_used || 0), 0);
  const sms = withSms && !noneChosen ? data.sms_reachable || 0 : 0;
  const pct = Number(percent) || 0;
  const example = products.find((p) => isChosen(p.id));

  const reason =
    data.busy ? 'Your last offer is still going out. This page updates by itself.'
    : !products.length ? `Nobody has your products in their cart right now. Shoppers show up here once an item has been in their cart for ${limits.min_hours_in_cart || 1} hour(s).`
    : noneChosen ? 'Tick at least one product.'
    : !people ? `Everyone with these products already got an offer from you in the last ${limits.cooldown_days || 7} days.`
    : pct < (limits.min_percent || 5) || pct > (limits.max_percent || 50) ? `Choose between ${limits.min_percent || 5}% and ${limits.max_percent || 50}% off.`
    : withSms && !sms ? 'None of these shoppers has a verified Ghana number for SMS. Turn SMS off to send in the app and by email.'
    : withSms && sms > smsLeft ? `This needs ${plural(sms, 'SMS', 'SMS')} and you have ${smsLeft} left this month. Turn SMS off.`
    : '';

  const send = async () => {
    setBusy(true); setError(''); setDone('');
    try {
      await client.post('/api/v1/tools/cart-offers/', {
        percent: pct, valid_days: Number(days), note, with_sms: withSms, product_ids: allChosen ? [] : selected,
      });
      setDone(`Sending ${pct}% off to ${plural(people, 'shopper')}.`);
      setNote(''); setWithSms(false);
      onSent();
    } catch (err) { setError(apiError(err)); } finally { setBusy(false); }
  };

  return (
    <Box sx={{ ...box, mb: 3 }}>
      <Typography sx={{ fontWeight: 700, fontSize: 17, mb: 0.5 }}>Products in shoppers&apos; carts</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        Tick the products the discount is for. Each shopper gets it only on the ticked products in their own cart.
      </Typography>
      <Stack spacing={1} sx={{ mb: 2.5 }}>
        {products.map((p) => (
          <Box key={p.id} onClick={() => toggle(p.id)} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, p: 1, pr: 1.5, cursor: 'pointer',
            borderRadius: '12px', border: '1px solid', borderColor: isChosen(p.id) && !noneChosen ? 'text.primary' : 'divider' }}>
            <Checkbox checked={isChosen(p.id) && !noneChosen} size="small" sx={{ p: 0.5 }} />
            <Avatar variant="rounded" src={p.image || undefined} sx={{ width: 44, height: 44, bgcolor: 'action.hover' }}>
              <ShoppingCartOutlinedIcon fontSize="small" />
            </Avatar>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography fontWeight={600} noWrap>{p.title}</Typography>
              <Typography variant="caption" color="text.secondary">{money(p.price)}</Typography>
            </Box>
            <Chip size="small" label={plural(p.shoppers, 'shopper')} sx={{ fontWeight: 700 }} />
          </Box>
        ))}
        {!products.length && (
          <Typography color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>No products in carts right now.</Typography>
        )}
      </Stack>

      {error && <Alert severity="error" sx={{ mb: 2, borderRadius: '10px' }}>{error}</Alert>}
      {done && <Alert severity="success" sx={{ mb: 2, borderRadius: '10px' }} onClose={() => setDone('')}>{done}</Alert>}

      <Stack spacing={2}>
        <Box>
          <Typography variant="caption" color="text.secondary">Discount</Typography>
          <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap', mt: 0.5, alignItems: 'center' }}>
            {PERCENTS.map((v) => (
              <Chip key={v} clickable label={`${v}% off`} onClick={() => setPercent(v)} variant={pct === v ? 'filled' : 'outlined'}
                sx={{ fontWeight: 600, ...(pct === v && { bgcolor: 'text.primary', color: 'background.paper' }) }} />
            ))}
            <TextField size="small" type="number" label="Other %" value={percent} onChange={(e) => setPercent(e.target.value)}
              inputProps={{ min: limits.min_percent || 5, max: limits.max_percent || 50 }} sx={{ ...fieldSx, width: 110 }} />
          </Stack>
        </Box>
        <TextField select size="small" label="Valid for" value={days} onChange={(e) => setDays(e.target.value)} sx={{ ...fieldSx, maxWidth: 220 }}>
          {Array.from({ length: (limits.max_days || 14) - (limits.min_days || 1) + 1 }, (_, i) => i + (limits.min_days || 1)).map((d) => (
            <MenuItem key={d} value={d}>{plural(d, 'day')}</MenuItem>
          ))}
        </TextField>
        <TextField size="small" label="A short note (optional)" value={note} onChange={(e) => setNote(e.target.value.slice(0, 120))} sx={fieldSx}
          helperText={`${note.length}/120 · e.g. "Thanks for choosing us, here's a little extra." Phone numbers and outside links aren't allowed.`} />

        {data.sms_allowance > 0 ? (
          <Box sx={{ p: 1.5, borderRadius: '12px', bgcolor: 'action.hover' }}>
            <FormControlLabel control={<Checkbox checked={withSms} onChange={(e) => setWithSms(e.target.checked)} />}
              label={<span><b>Also send by SMS</b> · reaches {plural(noneChosen ? 0 : data.sms_reachable, 'shopper')} with a verified Ghana number</span>} />
            {withSms && (
              <Typography variant="caption" color="text.secondary" component="div" sx={{ pl: 4 }}>
                Uses {plural(sms, 'SMS', 'SMS')} of your {smsLeft} left this month (shared with Messages to followers).
              </Typography>
            )}
          </Box>
        ) : (
          <Typography variant="caption" color="text.secondary">SMS isn&apos;t in your plan. Offers go out in the app and by email.</Typography>
        )}

        {example && pct > 0 && !noneChosen && (
          <Box sx={{ p: 1.5, borderRadius: '12px', border: '1px dashed', borderColor: 'divider' }}>
            <Typography variant="caption" color="text.secondary">What shoppers see</Typography>
            <Typography fontWeight={700}>{pct}% off {example.title} in your cart</Typography>
            <Typography variant="body2" color="text.secondary">
              {money(example.price)} → <b>{money(example.price * (1 - pct / 100))}</b> · for {plural(Number(days), 'day')} · applies by itself at checkout, once, for them only
            </Typography>
          </Box>
        )}

        {reason && <Alert severity="info" sx={{ borderRadius: '10px' }}>{reason}</Alert>}
        <Box>
          <Button variant="contained" disableElevation onClick={send} disabled={busy || !!reason}
            startIcon={busy ? <CircularProgress size={14} color="inherit" /> : <SendOutlinedIcon />}
            sx={{ borderRadius: '10px', fontWeight: 700, minHeight: 44, bgcolor: 'text.primary', color: 'background.paper',
              '&.Mui-disabled': { bgcolor: 'action.disabledBackground', color: 'text.disabled' } }}>
            Send to {plural(people, 'shopper')}{sms ? ` (+${sms} SMS)` : ''}
          </Button>
        </Box>
        <Typography variant="caption" color="text.secondary">
          You pay the discount: it comes off your earnings on the orders that use it. Shoppers hear about it in the app, by email unless
          they turned off offers from stores{data.sms_allowance ? ', and by SMS if you tick it' : ''}. Each shopper gets at most one cart
          offer from you every {limits.cooldown_days || 7} days{limits.max_recipients ? `, and up to ${limits.max_recipients} shoppers get each offer (newest carts first)` : ''}.
        </Typography>
      </Stack>
    </Box>
  );
}

function CartOffers() {
  const [selected, setSelected] = useState([]);           // [] = every product
  const query = selected.length && selected[0] !== -1 ? `?products=${selected.join(',')}` : '';
  const { data, mutate, isLoading } = useSWR(`/api/v1/tools/cart-offers/${query}`, fetcher, {
    keepPreviousData: true,
    refreshInterval: (d) => (d?.busy || d?.results?.some((o) => ['queued', 'sending'].includes(o.status)) ? 4000 : 0),
  });
  // A product that left every cart can't stay ticked.
  useEffect(() => {
    if (!data?.products || !selected.length || selected[0] === -1) return;
    const ids = new Set(data.products.map((p) => p.id));
    const kept = selected.filter((id) => ids.has(id));
    if (kept.length !== selected.length) setSelected(kept);
  }, [data?.products, selected]);

  if (isLoading || !data) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress size={28} /></Box>;
  return (
    <Box>
      <Typography color="text.secondary" sx={{ mb: 2, maxWidth: 720 }}>
        Shoppers who added your products to their cart but haven&apos;t bought yet. Send them a special discount to help them decide.
        It&apos;s a personal coupon that applies by itself at checkout. You see how many shoppers, never who they are.
      </Typography>
      <Stack direction="row" sx={{ gap: 2, flexWrap: 'wrap', mb: 3 }}>
        <Stat value={data.shoppers} label="Shoppers you can send an offer to" />
        <Stat value={data.waiting} label={`Already got one in the last ${data.limits?.cooldown_days || 7} days`} />
      </Stack>
      <Compose data={data} selected={selected} setSelected={setSelected} onSent={() => mutate()} />

      <Typography fontWeight={700} sx={{ mb: 1 }}>Sent offers</Typography>
      <Stack spacing={1}>
        {(data.results || []).map((o) => (
          <Box key={o.id} sx={{ p: 1.75, borderRadius: '12px', border: '1px solid', borderColor: 'divider' }}>
            <Stack direction="row" justifyContent="space-between" spacing={1}>
              <Typography fontWeight={700} sx={{ minWidth: 0 }} noWrap>
                {o.percent}% off · {o.products.length ? o.products.join(', ') : 'All products'}
              </Typography>
              <Chip size="small" label={STATUS[o.status]} color={o.status === 'sent' ? 'success' : o.status === 'failed' ? 'error' : 'default'} variant="outlined" />
            </Stack>
            <Typography variant="caption" color="text.secondary" component="div" sx={{ mt: 0.5 }}>
              {new Date(o.created_at).toLocaleString()} · valid {plural(o.valid_days, 'day')}
              {o.status === 'sent' && ` · ${plural(o.recipients, 'shopper')}, ${o.emailed} by email${o.with_sms ? `, ${o.sms_sent} by SMS` : ''}`}
              {o.status === 'queued' && ' · waiting to go out (usually a few seconds)'}
            </Typography>
            {o.status === 'sent' && o.recipients > 0 && (
              <Typography variant="body2" sx={{ mt: 0.5 }}>
                <b>{plural(o.used, 'order')}</b> used it · {money(o.sales)} in sales · {money(o.discount_given)} discount given
              </Typography>
            )}
            {o.note && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>&ldquo;{o.note}&rdquo;</Typography>}
            {o.error && <Alert severity={o.status === 'failed' ? 'error' : 'warning'} sx={{ mt: 1, py: 0, borderRadius: '10px' }}>{o.error}</Alert>}
          </Box>
        ))}
        {!data.results?.length && <Typography color="text.secondary" sx={{ py: 3, textAlign: 'center' }}>No offers sent yet.</Typography>}
      </Stack>
    </Box>
  );
}

export default function CartOffersPage() {
  return (
    <PageContainer title="Cart offers" breadcrumbs={[{ title: 'Seller tools', path: '/tools' }, { title: 'Cart offers' }]}>
      <ToolGate toolKey="cart_offers"><CartOffers /></ToolGate>
    </PageContainer>
  );
}
