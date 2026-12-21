// Browser-only help. Match the most specific question before broad words like "ticket".
function seatzoHelp(q,topic=''){
 const rules=[
 ['admin',/\b(admin|owner|organizer)\b/, 'For admin access use the owner email and separate admin password. Forgot password? sends a Gmail code. Verify it, set a new password of at least 12 characters, then sign in again. Changing it keeps bookings and events.', 'Admin sign-in','/admin','Reset admin password','/admin/forgot'],
 ['auth',/authenticator/, 'Open your account menu → Google Authenticator. Pair the app privately using the setup QR, then enter its current code on Seatzo. Those codes come from your device, not SMS.'],
 ['login',/forgot|password|passw[o0]rd|sign.?in|log.?in|sign.?up|account locked|otp|verification code|gmail code|code.*(arriv|receiv|nahi|expire)|google.*block/, 'Use the same account you booked with. For a forgotten Seatzo password, choose Forgot password, enter your email, verify the newest six-digit code, then choose a new password. For Google sign-in, open Seatzo directly in your browser.', 'Forgot password','recover','Customer login','login'],
 ['delivery',/pdf|resend|e-?mail.*ticket|ticket.*(mail|inbox|sent)|gmail|attachment/, 'Open My tickets → Verify email for tickets if prompted → Email all active tickets. Check Spam and the delivery status before retrying. Resending a PDF doesn’t create a booking.', 'My tickets','tickets'],
 ['tickets',/missing|lost|not showing|sync|disappear|nahi dikh|my bookings?|my tickets?|meri ticket|mere ticket|wallet/, 'Sign in with the original booking account. My tickets includes event and stadium reservations. If a ticket is missing, refresh and check the account before booking again.', 'Open My tickets','tickets'],
 ['qr',/\bqr\b|scann?er|scan ticket|barcode/, 'Open My tickets → Show QR for the correct seat. A regular camera may display a code or link. Gate staff use Seatzo’s gate scanner. Keep each QR private. These passes do not grant real admission.', 'Open My tickets','tickets'],
 ['hold',/hold|timer|reserved.*seat|seat.*locked/, 'A hold temporarily blocks seats during checkout. Confirm before the countdown ends or choose Release seats. Replacing a hold gives up the previous selection. A hold is not a confirmed ticket.'],
 ['cancel',/refund|cancel|reschedule|delete.*booking|change.*(booking|ticket)/, 'Open the reservation in My tickets and check Manage ticket for available actions. Payments are simulated. Chat cannot change or cancel a booking.', 'My tickets','tickets'],
 ['payment',/aadhaar|aadhar|payment|upi|card details|real money|real ticket|real match|valid.*admission|is .*real/, 'Seatzo is a booking simulation. No real charge or stadium admission. Use the checkout demo code for the Aadhaar step. Never enter a real ID number, banking password or payment OTP here.'],
 ['compare',/pin view|compare.*(seat|view)|save.*view/, 'Preview a seat in 3D and choose Pin view. Pick another seat in the same stadium, then open Compare to review the views and prices. Pinning doesn’t reserve either seat.'],
 ['motion',/gyro|tilt|motion sensor|\b360\b|tour|rotate|day mode|night mode|night view/, 'Drag the stadium to rotate or use 360° Tour. On supported phones tilt works automatically when motion access is allowed. Easy read and reduced motion can disable tilt. Use Day or Night to switch lighting.'],
 ['effects',/firework|confetti|easy read|animation|contrast|larger (text|buttons)/, 'Open Quick actions (Ctrl + K on desktop). Fireworks & confetti toggles effects. Easy read increases contrast and tap sizes and reduces movement.'],
 ['passport',/passport|badges?|milestone/, 'Open Fan passport inside My tickets to see your stadium collection and milestones.', 'My tickets','tickets'],
 ['booking',/how.*(book|buy|select|pay)|booking process|kaise.*book|book.*kaise|checkout|book a ticket/, 'Choose a match, check the venue and time, then pick a section and up to eight seats. Review the total, complete the simulated checkout and find the passes in My tickets.', 'Browse events','/events','My tickets','tickets'],
 ['stadium',/change stadium|switch stadium|find a stadium|choose a stadium|stadium list/, 'Choose Change stadium, then search by stadium, city or country. Filter by sport or region to narrow the list.', 'Change stadium','pick'],
 ['overview',/what.*seatzo|about seatzo|website|what can you|features|^help$|how.*work/, 'Explore stadiums in 3D, compare views, find fixtures and simulate bookings. Ask “RCB matches in April”, “3 together under ₹5000 total”, “gate for section 106 seat 8” or “missing ticket PDF”.', 'Browse events','/events','Choose stadium','pick']
 ]
 if(/^(still|and |what if|why|how|it |didn|not |no |nahi|code |wrong|again|forgot|resend|otp|password|reset)/.test(q)&&!/\b(customer|admin|ticket|match|seat|stadium)\b/.test(q)){
  if(['login','admin'].includes(topic)&&/code|otp|arriv|receiv|expire|resend|nahi|inbox|spam/.test(q))return [topic,null,'Allow a minute for Gmail, then check Spam. Use only the newest code within 10 minutes. Request another after the cooldown. Never paste a code in chat.',topic==='admin'?'Admin recovery':'Forgot password',topic==='admin'?'/admin/forgot':'recover']
  if(topic==='admin'&&/password|login|reset|wrong|still/.test(q))return rules[0]
  if(topic==='delivery'&&/still|arriv|receiv|resend|nahi/.test(q))return rules[3]
 }
 return rules.find(([,pattern])=>pattern.test(q))
}
if(typeof module!=='undefined')module.exports=seatzoHelp
