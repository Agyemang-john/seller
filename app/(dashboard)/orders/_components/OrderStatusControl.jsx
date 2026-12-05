'use client';

/**
 * The store's part of an order only moves forward (backend: order/fulfilment.py
 * check_seller_transition), so instead of a dropdown of every status this shows
 * where the order stands, the one next step, and a cancel that asks why.
 * Cancelling puts the stock back and queues the shopper's refund.
 */
import { useState } from 'react';
import {
  Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
  FormControlLabel, Radio, RadioGroup, Stack, TextField, Typography,
} from '@mui/material';
import { createAxiosClient } from '@/utils/clientFetch';
import { storePayment } from './payment';

const LABEL = {
  pending: 'New order',
  processing: 'Packing',
  shipped: 'Shipped',
  partially_delivered: 'Partly delivered',
  delivered: 'Delivered',
  canceled: 'Cancelled',
};
const COLOR = { pending: 'warning', processing: 'info', shipped: 'primary', partially_delivered: 'success', delivered: 'success', canceled: 'default' };

const NEXT = {
  pending:    { status: 'processing', label: 'Accept & start packing', confirm: 'The customer is told you are preparing their order.' },
  processing: { status: 'shipped',    label: 'Mark as shipped',        confirm: 'Only do this once the parcel has left. Adding a shipment below also does it and gives the customer tracking.' },
  shipped:    { status: 'delivered',  label: 'Mark as delivered',      confirm: 'Only when the customer has the parcel. Their return window starts now.' },
};

const errorText = (err, fallback) => err?.response?.data?.error || err?.response?.data?.detail || fallback;

export default function OrderStatusControl({ order, onChange }) {
  const current = order.seller_status || order.status;
  const next = NEXT[current];
  const canCancel = ['pending', 'processing', 'shipped'].includes(current);
  // What the customer paid online for this store's items is refunded (order/payment_split.refund_for).
  const { paidOnline, money } = storePayment(order);
  const prepaid = paidOnline > 0;

  const [confirming, setConfirming] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const send = async (body) => {
    setBusy(true);
    setError('');
    try {
      const { data } = await createAxiosClient().put(`/api/v1/vendor/orders/${order.id}/status/`, body);
      onChange(data);
      setConfirming(false);
      setCancelOpen(false);
    } catch (err) {
      setError(errorText(err, 'Could not update the order. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box>
      <Stack direction="row" alignItems="center" spacing={1} flexWrap="wrap" useFlexGap>
        <Chip size="small" label={LABEL[current] || current} color={COLOR[current] || 'default'} sx={{ fontWeight: 600 }} />
        {next && !confirming && (
          <Button size="small" variant="contained" disableElevation disabled={busy}
            onClick={() => { setError(''); setConfirming(true); }} sx={{ textTransform: 'none', fontWeight: 600, borderRadius: '8px' }}>
            {next.label}
          </Button>
        )}
        {canCancel && !confirming && (
          <Button size="small" color="error" disabled={busy}
            onClick={() => { setError(''); setReason(''); setNote(''); setCancelOpen(true); }} sx={{ textTransform: 'none', fontWeight: 600 }}>
            Cancel order
          </Button>
        )}
      </Stack>

      {confirming && next && (
        <Box sx={{ mt: 1.25, p: 1.25, borderRadius: '10px', bgcolor: 'action.hover' }}>
          <Typography variant="body2" sx={{ mb: 1 }}>{next.confirm}</Typography>
          <Stack direction="row" spacing={1}>
            <Button size="small" variant="contained" disableElevation disabled={busy}
              onClick={() => send({ status: next.status })} sx={{ textTransform: 'none', fontWeight: 600 }}>
              {busy ? 'Saving…' : `Yes, ${next.label.toLowerCase()}`}
            </Button>
            <Button size="small" disabled={busy} onClick={() => setConfirming(false)} sx={{ textTransform: 'none' }}>Not yet</Button>
          </Stack>
        </Box>
      )}

      {error && !cancelOpen && <Alert severity="error" sx={{ mt: 1.25 }}>{error}</Alert>}

      <Dialog open={cancelOpen} onClose={() => !busy && setCancelOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle sx={{ fontWeight: 700 }}>Cancel your part of this order?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
            The items go back into your stock{prepaid ? ` and the customer gets back the ${money(paidOnline)} they paid online` : ''}.
            Cancellations count towards your cancellation rate, so pick the real reason.
          </Typography>
          <RadioGroup value={reason} onChange={(e) => setReason(e.target.value)}>
            {(order.cancel_reasons || []).map((r) => (
              <FormControlLabel key={r.value} value={r.value} control={<Radio size="small" />}
                label={<Typography variant="body2">{r.label}</Typography>} />
            ))}
          </RadioGroup>
          <TextField fullWidth size="small" label="Note for your records (optional)" value={note}
            onChange={(e) => setNote(e.target.value.slice(0, 120))} sx={{ mt: 1 }} />
          {error && <Alert severity="error" sx={{ mt: 1.5 }}>{error}</Alert>}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button disabled={busy} onClick={() => setCancelOpen(false)} sx={{ textTransform: 'none' }}>Keep the order</Button>
          <Button color="error" variant="contained" disableElevation disabled={busy || !reason}
            onClick={() => send({ status: 'canceled', reason, note })} sx={{ textTransform: 'none', fontWeight: 600 }}>
            {busy ? 'Cancelling…' : 'Cancel order'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
