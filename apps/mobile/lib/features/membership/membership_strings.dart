/// Words for the Pro membership screens (P2-M2). Kept here, not in the ARB file, so the shared localisation files do not
/// have to be regenerated while other milestones edit them (the same choice as `PaymentStrings`, DEC-108). Prices and
/// dates are always passed in: the amount comes from the server's plan setting, never from this file.
class MembershipStrings {
  const MembershipStrings._();

  // ---- plan card ----
  static const planPro = 'Atarah Pro';
  static String proRenews(String date, String price) =>
      'Atarah Pro · Renews $date · $price';
  static String proEnds(String date) =>
      'Atarah Pro · Ends $date. It will not renew.';
  static String proUntil(String date, String source) =>
      'Atarah Pro · $source until $date';
  static String proPastDue(String graceEnds) =>
      'Your payment is due. Pro stays on until $graceEnds.';
  static const sourceScholarship = 'Scholarship';
  static const sourceGrant = 'Granted by Atarah';
  static const sourcePartner = 'Partner access';
  static const expiredNote =
      'Your Pro has ended. Upgrade to open mentorship, verification and premium Skill Labs again.';

  // ---- billing ----
  static const billing = 'Billing';
  static String nextPayment(String amount, String date) =>
      'Next payment: $amount on $date';
  static String lastPayment(String amount, String date) =>
      'Last payment: $amount on $date';
  static const noPaymentsYet = 'No payments yet.';
  static const mpesaRenewal =
      'You confirm each month with an M-Pesa prompt. Nothing is charged automatically.';
  static const noBillingForGrant =
      'This Pro does not renew, so there is nothing to pay.';

  // ---- actions ----
  static String renewNow(String price) => 'Renew now · $price';
  static const cancelSubscription = 'Cancel subscription';
  static const keepPro = 'Keep Pro';
  static const resumeSubscription = 'Resume subscription';
  static const checkScholarship = 'Check scholarship eligibility';
  static const scholarshipStatus = 'Your scholarship application';

  // ---- cancel dialog ----
  static const cancelTitle = 'Cancel Atarah Pro?';
  static String cancelBody(String date) =>
      'You keep Pro until $date. It will not renew and you will not be charged again. After that, mentorship booking, verification and premium Skill Labs close. You can upgrade again any time.';
  static const cancelBodyNoDate =
      'Pro will not renew. Mentorship booking, verification and premium Skill Labs close when this period ends.';
  static const cancelledDone = 'Cancelled. Pro stays on until the period ends.';
  static const resumedDone = 'Welcome back. Pro will renew as before.';

  // ---- payment ----
  static const paymentTitle = 'Atarah Pro · 1 month';
  static const welcome = 'You are on Atarah Pro.';
  static const renewed = 'Pro renewed. Thank you.';

  // ---- scholarship status box ----
  static const scholarshipOpen =
      'Your application is waiting for review. We will notify you.';
  static String scholarshipApproved(String? note) =>
      note == null || note.isEmpty
      ? 'Your scholarship was approved.'
      : 'Your scholarship was approved. $note';
  static String scholarshipRejected(String? note) =>
      note == null || note.isEmpty
      ? 'Your last application was not approved. You can apply again.'
      : 'Your last application was not approved: $note You can apply again.';

  // ---- scholarship form ----
  static const scholarshipTitle = 'Scholarship';
  static const scholarshipIntro = 'Apply for free Pro for a limited time.';
  static const category = 'Category';
  static const categoryStudent = 'Student';
  static const categoryProgramme = 'Programme participant';
  static const categoryOther = 'Other';
  static const institution = 'Institution or programme';
  static const institutionHint = 'Where you study or the programme you are on';
  static const statement = 'Why would Pro help you?';
  static const statementHint = 'A few sentences are enough.';
  static const evidence = 'Evidence (optional)';
  static const evidenceHelp =
      'A student card, admission letter or programme letter. A photo or PDF. Only the review team can open it.';
  static const addEvidence = 'Add a file';
  static const removeEvidence = 'Remove file';
  static const send = 'Send application';
  static const sent = 'Application sent. We will notify you.';
  static const withdraw = 'Withdraw application';
  static const withdrawn = 'Application withdrawn.';
  static const errInstitution = 'Tell us where you study or your programme.';
  static const errStatement = 'Please write at least 20 characters.';
  static const errCategory = 'Choose a category.';
  static const alreadyPro =
      'You already have Pro, so there is nothing to apply for right now.';
  static const fileTooBig = 'That file is too large. Choose one under 10 MB.';
}
