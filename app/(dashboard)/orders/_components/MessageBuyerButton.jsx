'use client';

/**
 * "Message buyer" on an order (backend: chat/services.py start_order_conversation).
 * Opens the existing chat with this buyer, or lets the store write the first
 * message. Hidden for guest orders (no account to chat with); for stores whose
 * plan has no chat it links to Plans instead.
 */
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField, Typography,
} from '@mui/material';
import ChatBubbleOutlineRoundedIcon from '@mui/icons-material/ChatBubbleOutlineRounded';
import { createAxiosClient } from '@/utils/clientFetch';

const MAX = 1000;

export default function MessageBuyerButton({ orderId, orderNumber }) {
  const router = useRouter();
  const [state, setState] = useState({ loading: true });
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    createAxiosClient().get(`/api/v1/chat/orders/${orderId}/`)
      .then(({ data }) => setState({ conversationId: data.conversation_id }))
      .catch((err) => setState({ status: err?.response?.status || 0 }));
  }, [orderId]);

  if (state.loading || state.status === 409 || state.status === 404 || state.status === 0) return null;

  const sx = { textTransform: 'none', fontWeight: 600 };
  const icon = <ChatBubbleOutlineRoundedIcon fontSize="small" />;

  if (state.status === 403) {
    return (
      <Button variant="outlined" startIcon={icon} component={Link} href="/subscribe" sx={sx}>
        Message buyer (Basic plan)
      </Button>
    );
  }
  if (state.conversationId) {
    return (
      <Button variant="outlined" startIcon={icon} component={Link} href={`/messages?c=${state.conversationId}`} sx={sx}>
        Open chat with buyer
      </Button>
    );
  }

  const send = async () => {
    setBusy(true);
    setError('');
    try {
      const { data } = await createAxiosClient().post(`/api/v1/chat/orders/${orderId}/`, { body: body.trim() });
      router.push(`/messages?c=${data.conversation_id}`);
    } catch (err) {
      setError(err?.response?.data?.detail || 'Could not send the message. Please try again.');
      setBusy(false);
    }
  };

  return (
    <>
      <Button variant="outlined" startIcon={icon} onClick={() => { setError(''); setOpen(true); }} sx={sx}>
        Message buyer
      </Button>
      <Dialog open={open} onClose={() => !busy && setOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle sx={{ fontWeight: 700 }}>Message the buyer</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
            About order #{orderNumber}. The buyer gets it in their Negromart messages. Keep payment and contact on
            Negromart: messages with phone numbers or payment details are blocked.
          </Typography>
          <TextField
            autoFocus fullWidth multiline minRows={3} value={body}
            placeholder="e.g. Your order is packed and leaves tomorrow morning."
            onChange={(e) => setBody(e.target.value.slice(0, MAX))}
            helperText={`${body.length}/${MAX}`}
          />
          {error && <Alert severity="error" sx={{ mt: 1.5 }}>{error}</Alert>}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button disabled={busy} onClick={() => setOpen(false)} sx={{ textTransform: 'none' }}>Cancel</Button>
          <Button variant="contained" disableElevation disabled={busy || !body.trim()} onClick={send} sx={sx}>
            {busy ? 'Sending…' : 'Send'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
