/// Copy for the contextual AI sheets (P3-M2). Kept in one place, like the other feature string sets.
/// The disclaimers are the wording the Master Prompt fixes; do not reword them.
abstract final class AiStrings {
  /// Master Prompt P3-M2 items 1 to 3.
  static const writingDisclaimer =
      "Check facts and names before applying — you're responsible for what you publish.";

  /// Master Prompt P3-M2 item 4.
  static const summaryDisclaimer =
      'AI-assisted summary · review before relying on it';

  static const learnDisclaimer =
      "AI-assisted suggestions from Atarah's published catalogue. Check they suit you.";

  /// Master Prompt P3-M1 item 5.
  static const unavailable =
      "AI help isn't available right now. Your work is unchanged.";

  static const bioTitle = 'Improve my bio';
  static const draftBioTitle = 'Help me write this';
  static const projectTitle = 'Help me describe this';
  static const oppTitle = 'In plain words';
  static const learnTitle = 'What should I learn next?';

  static const current = 'Current';
  static const suggestion = 'Suggestion';
  static const nothingYet = 'Nothing written yet';
  static const tone = 'Tone';
  static const toneProfessional = 'Professional';
  static const toneWarm = 'Warm';
  static const toneShort = 'Short';
  static const generating = 'Writing a suggestion…';
  static const tryAgain = 'Try again';
  static const copy = 'Copy';
  static const copied = 'Copied';
  static const applied = 'Applied. You can still edit it.';
  static const applyFailed =
      "That couldn't be applied. Your work is unchanged.";
  static const quotaPrefix = 'AI help used this month';
  static String quota(int used, int cap) => '$quotaPrefix: $used of $cap';

  static const saveFirst =
      'Add a title and save this project first, then ask for help.';

  static const qualifyHeading = 'Where you stand';
  static const keyPoints = 'Key points';
  static const missingHeading = 'Missing from your profile';
  static const helpPrepare = 'Help me prepare';
  static const prepareDone = 'Checklist saved to this opportunity';
  static const checklistTitle = 'Your checklist';
  static const fixNow = 'Fix';
  static const done = 'Done';

  static const learnEmpty =
      'No recommendation fits right now. Browse the catalogue instead.';
  static const open = 'Open';
}
