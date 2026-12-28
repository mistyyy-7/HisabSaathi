const hints: Record<string, string> = {
  "No speech was detected. Check your microphone and record again.":
    "आवाज़ सुनाई नहीं दी। माइक जाँचें और फिर रिकॉर्ड करें।",
  "Another recording is being transcribed. Retry in a moment.":
    "दूसरी रिकॉर्डिंग पढ़ी जा रही है। थोड़ी देर बाद फिर कोशिश करें।",
  "Record an entry shorter than two minutes.": "दो मिनट से छोटी एंट्री रिकॉर्ड करें।",
  "Local speech recognition needs setup. Run npm run voice:setup on the server, then retry this recording.":
    "सर्वर पर npm run voice:setup चलाएँ, फिर रिकॉर्डिंग दोबारा प्रोसेस करें।",
  "Transcription timed out. Try a shorter recording.":
    "रिकॉर्डिंग पढ़ने में समय लगा। छोटी रिकॉर्डिंग आज़माएँ।",
  "Could not read this recording. Record again or type the statement.":
    "रिकॉर्डिंग पढ़ नहीं पाए। दोबारा रिकॉर्ड करें या लिखें।",
  "Is this a sale or a customer payment?": "यह बिक्री है या ग्राहक का भुगतान?",
  "What was the total sale amount?": "कुल बिक्री कितनी थी?",
  "How much money was received?": "कितने पैसे मिले?",
  "Enter a positive sale total and an amount received within the total.":
    "बिक्री की रकम शून्य से अधिक होनी चाहिए। मिले पैसे कुल बिक्री से अधिक नहीं हो सकते।",
  "Enter a payment greater than zero.": "शून्य से अधिक भुगतान राशि भरें।",
  "Choose a valid entry date.": "सही तारीख चुनें।",
  "What is the customer’s name?": "ग्राहक का नाम क्या है?",
  "Which customer is this for? Choose a customer or add a new one.":
    "यह किसका खाता है? ग्राहक चुनें या नया ग्राहक जोड़ें।",
  "Choose an existing customer.": "सूची से ग्राहक चुनें।",
  "Add a different identifying label for this customer.":
    "एक ही नाम के ग्राहक के लिए अलग पहचान लिखें।",
  "Payment exceeds the customer’s outstanding balance on this date.":
    "इस तारीख पर ग्राहक का बाकी भुगतान से कम है। राशि जाँचें।",
  "This change would leave a later payment above the outstanding balance.":
    "इस बदलाव से बाद का भुगतान उस समय के बाकी से अधिक हो जाएगा। पुरानी एंट्री सुरक्षित है।",
  "This draft changed. Reopen it from Drafts.":
    "यह ड्राफ़्ट बदल गया है। ड्राफ़्ट सूची से फिर खोलें।",
  "Reopen the latest saved draft.": "नवीनतम सहेजा ड्राफ़्ट फिर खोलें।",
  "This entry changed. Open its latest version.":
    "यह एंट्री बदल गई है। सूची से फिर खोलें।",
  "Saved on this phone · Waiting for internet.":
    "फ़ोन पर सहेजा · इंटरनेट का इंतज़ार।",
  "Live processing is unavailable. Retry later or enter the details manually.":
    "लाइव सेवा उपलब्ध नहीं है। बाद में कोशिश करें या हाथ से दर्ज करें।",
  "Processing failed. Retry or enter the details manually.":
    "प्रोसेस नहीं हुआ। फिर कोशिश करें या हाथ से दर्ज करें।",
  "Could not read these details. Check the input or use manual entry.":
    "विवरण पढ़ नहीं पाए। इनपुट जाँचें या हाथ से लिखें।",
  "Choose an image smaller than 12 MB.": "12 MB से छोटी फोटो चुनें।",
  "Amount is too large.": "रकम बहुत बड़ी है।",
  "The stated amounts disagree. Check the amount received.":
    "रकम मेल नहीं खाती। मिले पैसे जाँचें।",
  "Failed to fetch": "नेटवर्क से संपर्क नहीं हुआ। इंटरनेट जाँचें और फिर कोशिश करें।",
};
export function readableError(error: unknown, hindi: boolean) {
  const raw = error instanceof Error ? error.message : String(error);
  const name = error instanceof Error ? error.name : "";
  if (
    [
      "QuotaExceededError",
      "InvalidStateError",
      "DatabaseClosedError",
      "OpenFailedError",
      "UnknownError",
      "AbortError",
    ].includes(name)
  )
    return hindi
      ? "फ़ोन पर सहेज नहीं पाए। ब्राउज़र स्टोरेज जाँचें, जगह खाली करें और फिर कोशिश करें।"
      : "Could not save on this device. Check browser storage, free some space and retry.";
  if (name === "TimeoutError" || raw === "Failed to fetch")
    return hindi
      ? "सेवा से संपर्क नहीं हुआ। इंटरनेट जाँचें और फिर कोशिश करें।"
      : "Could not reach the service. Check the connection and retry.";
  return hindi ? (hints[raw] ?? raw) : raw;
}
