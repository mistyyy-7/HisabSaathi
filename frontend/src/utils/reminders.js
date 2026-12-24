import { formatINR } from './format';

/**
 * Generates a plain, template-based WhatsApp reminder draft.
 * No AI is used and no messages are sent automatically.
 */
export function buildReminderDraft({
  customerName,
  pendingAmount,
  shopName,
  language = 'hinglish',
  dueNote = '',
}) {
  const safeName = customerName?.trim() || 'Customer';
  const safeShop = shopName?.trim() || 'Our Shop';
  const amountText = formatINR(pendingAmount);
  const trimmedNote = dueNote.trim();

  if (language === 'hindi') {
    const extra = trimmedNote ? `\n${trimmedNote}` : '';
    return `नमस्ते ${safeName} जी,\n\n${safeShop} की ओर से सादर सूचना है कि आपका ${amountText} का उधार शेष (pending) है।${extra}\n\nकृपया सुविधा अनुसार भुगतान कर दें। किसी भी जानकारी के लिए हमसे संपर्क करें।\n\nधन्यवाद,\n${safeShop}`;
  }

  if (language === 'english') {
    const extra = trimmedNote ? `\n${trimmedNote}` : '';
    return `Hello ${safeName},\n\nThis is a gentle reminder from ${safeShop} that a balance of ${amountText} is currently pending on your account.${extra}\n\nPlease clear the payment at your convenience. Feel free to message or call us if you have any questions.\n\nThank you,\n${safeShop}`;
  }

  // Default: friendly Hinglish template
  const extra = trimmedNote ? `\n${trimmedNote}` : '';
  return `Namaste ${safeName} ji,\n\n${safeShop} se gentle reminder hai ki aapka ${amountText} ka udhaar baaki hai.${extra}\n\nPlease apni suvidha ke hisaab se payment kar dijiyega. Koi doubt ho to batayein.\n\nDhanyavaad,\n${safeShop}`;
}
