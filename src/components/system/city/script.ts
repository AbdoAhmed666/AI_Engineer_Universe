/**
 * What the guide says, in English and in Egyptian Arabic.
 *
 * The two are written side by side, not translated: each has its own jokes.
 * The jokes are about him, his lamps and his knees. The facts around them
 * come from `@/lib/projects`, `@/lib/architecture`, Experience and About, and
 * are the same in both languages.
 *
 * `id` is also the name of the recording:
 * `public/city/voice/<en|ar>/<id>.mp3`. In a conversation each turn has its own. A line with no recording is shown for
 * as long as it takes to read, so files can be added one at a time.
 */

import { storehouseOpen } from "./opening";

export type Language = "en" | "ar";
export type Text = Readonly<Record<Language, string>>;

/** Who is speaking: the guide, or his friend at the storehouse. */
export type Speaker = "keeper" | "sayed";

/** One person's turn in a conversation. Its recording has a name of its own. */
export interface Turn {
  readonly name: string;
  readonly who: Speaker;
  readonly say: Text;
  /** Said only until the storehouse opens, and then left out. */
  readonly before?: true;
}

export interface Line {
  readonly title: Text;
  readonly say: Text;
  /** What is said there when it is a conversation; `say` is its first turn. */
  readonly turns?: readonly Turn[];
  /** Said on the way there. Its recording is `<id>-way`. */
  readonly way?: Text;
}

/** The guide and Sayed, by the ledger. */
const chat: readonly Turn[] = [
  {
    name: "chat-01-keeper", who: "keeper",
    say: {
      en: "Sayed, I brought you a guest. Try smiling. Once a year won't hurt.",
      ar: "يا عم سيد، جايبلك ضيف. ابتسم يا راجل، مرة في السنة مش هتخسّرك حاجة.",
    },
  },
  {
    name: "chat-02-sayed", who: "sayed",
    say: {
      en: "Welcome to the guest. And to the man who has owed me a crate since 1987.",
      ar: "أهلًا بالضيف. وأهلًا باللي عليه صندوق من سنة 1987.",
    },
  },
  {
    name: "chat-03-keeper", who: "keeper",
    say: { en: "I gave it back! I swear I gave it back!", ar: "رجّعته! والله رجّعته!" },
  },
  {
    name: "chat-04-sayed", who: "sayed",
    say: {
      en: "The ledger says he took a crate, on a Tuesday, at ten past four, eating a biscuit. It has no line that says he brought it back.",
      ar: "الدفتر بيقول: خد صندوق، يوم تلات، الساعة أربعة وعشرة، وكان بياكل سميط. مفيش سطر بيقول رجّعه.",
    },
  },
  {
    name: "chat-05-keeper", who: "keeper",
    say: {
      en: "So it remembers my biscuit, but not my honest face?",
      ar: "يعني فاكر السميط، وناسي إني راجل محترم؟",
    },
  },
  {
    name: "chat-06-sayed", who: "sayed",
    say: {
      en: "The ledger never forgets. You forgot my birthday, three years in a row.",
      ar: "الدفتر مابينساش. إنت اللي نسيت عيد ميلادي، تلات سنين ورا بعض.",
    },
  },
  {
    name: "chat-07-keeper", who: "keeper",
    say: { en: "Because you never tell me how old you are!", ar: "ما إنت عمرك ما قلت عندك كام سنة!" },
  },
  {
    name: "chat-08-sayed", who: "sayed",
    say: { en: "You don't have permission to read that.", ar: "المعلومة دي محتاجة صلاحيات." },
  },
  {
    name: "chat-09-keeper", who: "keeper", before: true,
    say: { en: "And when do you open? Or is that a secret too?", ar: "طب المخزن بيفتح إمتى؟ ولا دي كمان سر؟" },
  },
  {
    name: "chat-10-sayed", who: "sayed", before: true,
    say: {
      en: "January 10. The lessons, the games and the first episode all start that day. Your guest came early, so you two can't be related.",
      ar: "يوم 10 يناير. الدروس والألعاب وأول حلقة، كله بيبدأ يومها. والضيف جه بدري، يعني أكيد مش قريبك.",
    },
  },
  {
    name: "chat-11-keeper", who: "keeper",
    say: {
      en: "Come on, up we go, before he charges me for standing here.",
      ar: "يلا نطلع، قبل ما يحسبلي إيجار الوقفة.",
    },
  },
];

export const script = {
  street: {
    title: { en: "Good evening", ar: "مساء الفل" },
    say: {
      en: "Ah, a visitor! Good evening. I look after the lamps here. All these years, and not one of them has ever said thank you. Every building on this street is something Abdelrhman worked on, and every floor is one part of how it works. Come on. I'll do the walking, you just look interested.",
      ar: "يا أهلًا! نوّرت الشارع، وأنا أدرى الناس بالنور. أنا عم الفوانيس هنا، سنين بولّع فيهم ولا فانوس قالي كتّر خيرك. كل مبنى في الشارع ده حاجة عبدالرحمن اشتغل عليها، وكل دور حتة من طريقة شغلها. يلا بينا، أنا همشي وإنت ريّح.",
    },
  },

  // Shop Assistant ----------------------------------------------------------
  door: {
    title: { en: "Shop Assistant", ar: "محل قطع الغيار" },
    say: {
      en: "First stop, the parts shop. It belongs to a wholesale auto-parts distributor in Egypt, a paying client since September 2026. Their accounting program is from around 2008. It still works, which is more than I can say for my knees. What we built sits on top of it, and answers on the owner's phone.",
      ar: "أول محطة، محل قطع الغيار. صاحبه موزّع جملة في مصر، وعميل بيدفع من سبتمبر 2026. برنامج الحسابات عنده من أيام 2008، ولسه شغال، عكس ركبي. اللي عملناه راكب فوقيه، وبيرد على صاحب المحل في موبايله.",
    },
  },
  server: {
    title: { en: "Ground floor: shop data", ar: "الدور الأرضي: بيانات المحل" },
    say: {
      en: "Everything starts with this old computer. The books live in SQL Server 2008, and we only ever read them. We never write a thing back. Look with your eyes, not with your hands, as my mother used to say.",
      ar: "كل حاجة بتبدأ من الكمبيوتر العجوز ده. الدفاتر كلها عليه، في SQL Server 2008، وإحنا بنقرا بس. مابنكتبش فيه ولا حرف. زي ما أمي كانت بتقولي في محلات الإزاز: بُص بعينك مش بإيدك.",
    },
  },
  sync: {
    title: { en: "A fresh copy every 30 minutes", ar: "نسخة جديدة كل نص ساعة" },
    say: {
      en: "See that tube? Every half hour, a small copy of the data goes up to a free server. So if the shop's computer is switched off, the assistant still answers, and it tells you how old its copy is. I wish the fishmonger did that.",
      ar: "شايف الماسورة دي؟ كل نص ساعة نسخة صغيرة من البيانات بتطلع على سيرفر مجاني. يعني لو كمبيوتر المحل مقفول، المساعد برضه بيرد، وبيقولك نسخته بقالها قد إيه. يا ريت بتاع السمك يعمل كده.",
    },
  },
  forecast: {
    title: { en: "First floor: forecasting", ar: "الدور الأول: التوقع" },
    way: {
      en: "Into the lift. Mind the gap. There isn't one, I just like saying it.",
      ar: "اتفضل الأسانسير. ماتقلقش، لو وقف بينا هقولك.",
    },
    say: {
      en: "This table is 68 weeks of sales, for about 1,100 items. The question is, how many will sell in the next four weeks? Easy to ask. I can't even predict what I'm having for dinner. The bars only show the idea. The shop's real numbers stay with the shop.",
      ar: "الترابيزة دي 68 أسبوع مبيعات، لحوالي 1,100 صنف. والسؤال: هيتباع كام في الأربع أسابيع الجايين؟ سؤال سهل. ده أنا مش عارف أتوقع الغدا النهارده إيه. والعواميد دي للتوضيح بس، أرقام المحل الحقيقية عند صاحبها.",
    },
  },
  benchmark: {
    title: { en: "The simple method won", ar: "الطريقة البسيطة كسبت" },
    say: {
      en: "Four methods sat the same exam, on weeks they had never seen. The clever machine learning model came last! The winner is the gold one, a plain 13-week average. So that's what the shop uses, and the exam runs again every day. No favourites here.",
      ar: "أربع طرق دخلوا نفس الامتحان، على أسابيع عمرهم ما شافوها. موديل الـ machine learning الشيك طلع الأخير! واللي كسب الدهبي ده، متوسط آخر 13 أسبوع، بسيط وابن ناس. فالمحل ماشي بيه، والامتحان بيتعاد كل يوم. ومفيش كوسة.",
    },
  },
  alerts: {
    title: { en: "Second floor: decisions", ar: "الدور التاني: القرارات" },
    say: {
      en: "Four lamps, one for each kind of stock or pricing problem. When one lights up, the owner gets a message. Lamps that do their own work! Please don't tell my boss.",
      ar: "أربع لمض، كل واحدة لنوع مشكلة في المخزون أو الأسعار. أول ما واحدة تنوّر، صاحب المحل بتوصله رسالة. لمض بتشتغل لوحدها! أمانة عليك ماتقولش لحد، دي لقمة عيشي.",
    },
  },
  traders: {
    title: { en: "Who is worth the credit?", ar: "مين يستاهل الآجل؟" },
    say: {
      en: "Each trader gets a green, yellow or red light. The rules are written down, and the numbers behind every light are right there with it, so the owner can disagree. I disagreed with a red light once. It went badly.",
      ar: "كل تاجر ليه لمبة، خضرا أو صفرا أو حمرا. القواعد مكتوبة، والأرقام اللي ورا كل لمبة قدامك، عشان صاحب المحل يقدر يقول لأ. أنا مرة قلت لأ لإشارة حمرا، ودفعت.",
    },
  },
  search: {
    title: { en: "It forgives spelling", ar: "بيسامح في الإملا" },
    say: {
      en: "This is how people really type. Half a name, a letter wrong, always in a hurry. The search still finds the right part. I've been looking for my glasses since spring.",
      ar: "الناس بتكتب كده في الحقيقة: نص الاسم، وحرف غلط، ومستعجلين. والبحث برضه بيلاقي القطعة الصح. وأنا بدوّر على نضارتي من رمضان اللي فات.",
    },
  },
  questions: {
    title: { en: "Top floor: Telegram", ar: "آخر دور: تليجرام" },
    say: {
      en: "This is what the owner sees. You ask in everyday Egyptian Arabic, and you get the answer with its reasons. This screen is from the demo shop, so every number on it is made up. Please don't lend these people money.",
      ar: "ده اللي صاحب المحل بيشوفه. بتسأل بالبلدي، وبيرد عليك بالإجابة وأسبابها. الشاشة دي من محل تجريبي، فكل الأرقام اللي عليها متألّفة. يعني محدش يسلّف الناس دي حاجة.",
    },
  },
  reports: {
    title: { en: "Reports come on their own", ar: "التقارير بتيجي لوحدها" },
    say: {
      en: "The weekly report comes on its own, and opens with the three things to do first. This one is from the demo shop too. The whole system has 160 automated tests behind it, and costs nothing a month to host. Nothing! My lantern costs more than that.",
      ar: "تقرير الأسبوع بييجي لوحده، وأول حاجة فيه أهم تلات حاجات تتعمل. ده برضه من المحل التجريبي. والنظام كله وراه 160 اختبار أوتوماتيك، واستضافته بصفر جنيه في الشهر. صفر! ده الفانوس بتاعي بيصرف أكتر.",
    },
  },

  // Sales Assistant ---------------------------------------------------------
  "tower-door": {
    title: { en: "Sales Assistant", ar: "المنارة" },
    way: {
      en: "Next one is all the way down by the sea. It's a long walk, so I'll skip the part where I complain.",
      ar: "اللي بعده هناك عند البحر. المشوار طويل، فهعدّي الحتة اللي بشتكي فيها.",
    },
    say: {
      en: "The lighthouse. An AI sales assistant for a healthcare marketing client in Saudi Arabia, since November 2026. It drafts the replies, and a person approves every one. Who is the client? Nice try. I keep lamps, and I keep secrets.",
      ar: "المنارة. مساعد مبيعات لعميل تسويق طبي في السعودية، من نوفمبر 2026. بيكتب مسودة الرد، وكل رد لازم إنسان يوافق عليه. مين العميل؟ حلوة دي. أنا بحرس الفوانيس، وبحرس الأسرار.",
    },
  },
  "tower-knowledge": {
    title: { en: "Ground floor: knowledge", ar: "الدور الأرضي: المعرفة" },
    say: {
      en: "The company's own files, and a catalog of about 1,000 pages. It answers from these, and nothing else. It read the whole catalog. I fell asleep in the table of contents.",
      ar: "ملفات الشركة نفسها، وكتالوج حوالي 1,000 صفحة. ومنهم بيكتب الردود. قرا الكتالوج كله. أنا نمت في الفهرس.",
    },
  },
  "tower-drafting": {
    title: { en: "First floor: drafting", ar: "الدور الأول: المسودات" },
    say: {
      en: "It writes a reply from those files. Any figure without a source gets a red flag, so a person checks it. And each draft costs 10 to 13 US cents. My opinions are free, and look where that got me.",
      ar: "بيكتب الرد من الملفات دي. وأي رقم مالوش مصدر بياخد علم أحمر، عشان إنسان يراجعه. والمسودة بتتكلف من 10 لـ 13 سنت أمريكي. أنا كلامي ببلاش، وشوف وصّلني لفين.",
    },
  },
  "tower-evaluation": {
    title: { en: "Second floor: evaluation", ar: "الدور التاني: التقييم" },
    say: {
      en: "Oh, I love this room. About 1,400 automated tests, one little lamp for each, and an exam of 30 questions. Imagine lighting all of these with matches. I did imagine it. I had to sit down.",
      ar: "آه، الأوضة دي حبيبتي. حوالي 1,400 اختبار أوتوماتيك، لكل واحد لمبة، وامتحان من 30 سؤال. تخيّل تولّعهم كلهم بالكبريت. أنا تخيّلت. وقعدت أستريح.",
    },
  },
  "tower-releases": {
    title: { en: "Third floor: releases", ar: "الدور التالت: الإصدارات" },
    say: {
      en: "Three gates. First, locked. Then a one-week trial beside the sales team. Then live, and only on written approval. Six releases so far, and a backup every day. My backup is a second box of matches.",
      ar: "تلات بوابات. الأول مقفول. وبعدين تجربة أسبوع جنب فريق المبيعات. وبعدين التشغيل، وبموافقة مكتوبة بس. ستة إصدارات لحد دلوقتي، ونسخة احتياطي كل يوم. أنا الاحتياطي بتاعي علبة كبريت تانية.",
    },
  },
  "tower-review": {
    title: { en: "Top of the tower: human review", ar: "قمة المنارة: المراجعة البشرية" },
    say: {
      en: "Every reply starts as a draft. A person reads it, and then decides. The big light only comes on when somebody says yes. That's how it should be, with lamps and with everything else.",
      ar: "كل رد بيبدأ مسودة. إنسان يقراه، وبعدين يقرر. والنور الكبير مابينوّرش غير لما حد يقول آه. وده الأصول، في اللمض وفي أي حاجة تانية.",
    },
  },

  // Knowledge Assistant -----------------------------------------------------
  "library-door": {
    title: { en: "Knowledge Assistant", ar: "المكتبة" },
    way: {
      en: "Back up the street, to the library. Mind the tram. It never moves, but it likes the attention.",
      ar: "نرجع على أول الشارع، عند المكتبة. خد بالك من الترام، عمره ما اتحرك، بس بيحب نعمله حساب.",
    },
    say: {
      en: "The library. This one is an assistant that answers from its own documents, not off the top of its head. A librarian who has actually read the books! Do you know how rare that is?",
      ar: "المكتبة. ده مساعد بيجاوب من المستندات بتاعته، مش من دماغه. أمين مكتبة قرا الكتب فعلًا! دي عملة نادرة.",
    },
  },
  "library-corpus": {
    title: { en: "Ground floor: corpus", ar: "الدور الأرضي: المستندات" },
    say: {
      en: "Every document becomes a point in the air, and points that mean similar things sit close together. That's what the FAISS index searches. It's like a wedding. Every family finds its own table.",
      ar: "كل مستند بيتحول لنقطة في الهوا، والنقط اللي معناها قريب بتقعد جنب بعضها. ده اللي الـ FAISS index بيدوّر فيه. زي الأفراح بالظبط، كل عيلة بتتلم على ترابيزة.",
    },
  },
  "library-processing": {
    title: { en: "First floor: processing", ar: "الدور الأول: المعالجة" },
    say: {
      en: "First it finds the right pages, then it writes the answer from them. And see these two on the scale? Same model, before and after INT8. From 293 megabytes down to 120, so it runs on an ordinary processor. 58.9 percent, gone! I'd like the name of its doctor.",
      ar: "الأول بيلاقي الصفحات الصح، وبعدين يكتب الإجابة منها. وشايف الاتنين اللي على الميزان؟ نفس الموديل قبل وبعد INT8. من 293 ميجا لـ 120، عشان يشتغل على بروسيسور عادي. خس 58.9 في المية! هاتلي رقم دكتور الدايت ده.",
    },
  },
  "library-service": {
    title: { en: "Second floor: service", ar: "الدور التاني: الخدمة" },
    say: {
      en: "Other programs ask at this counter, through FastAPI, and the answer streams out word by word while it's being written. A bit like me. Only, it knows when to stop.",
      ar: "أي برنامج تاني بيسأل من الشباك ده، عن طريق FastAPI، والإجابة بتطلع كلمة كلمة وهي بتتكتب. زيي كده بالظبط. بس هو بيعرف يسكت.",
    },
  },
  "library-application": {
    title: { en: "Top floor: application", ar: "آخر دور: التطبيق" },
    say: {
      en: "And here a person just asks, and reads. The question goes down, the answer comes up, and nobody has to say the word embeddings out loud. You're welcome.",
      ar: "وهنا الواحد بيسأل ويقرا وبس. السؤال بينزل، والإجابة بتطلع، ومحدش مضطر ينطق كلمة embeddings. العفو.",
    },
  },

  // Interview Agent ---------------------------------------------------------
  "interview-door": {
    title: { en: "Interview Agent", ar: "قاعة المقابلات" },
    way: {
      en: "The next one makes people nervous. Straighten your collar. No, the other side.",
      ar: "اللي بعده الناس بتتوتر عنده. اعدل ياقتك. لأ، الناحية التانية.",
    },
    say: {
      en: "The interview hall. An AI interviewer that adapts its questions to you, and scores every answer by competency. Breathe. It's my interview that went wrong, not yours.",
      ar: "قاعة المقابلات. محاور بالذكاء الاصطناعي بيظبّط أسئلته عليك، وبيقيّم كل إجابة. خد نفس. أنا اللي سقطت في الإنترفيو، مش إنت.",
    },
  },
  "interview-data": {
    title: { en: "Ground floor: data", ar: "الدور الأرضي: البيانات" },
    say: {
      en: "PostgreSQL keeps the records, and a FAISS index finds what fits the candidate, so the questions feel made to measure. Like a good tailor. Except this one is ready on time.",
      ar: "PostgreSQL شايل السجلات، والـ FAISS index بيلاقي اللي يناسب المتقدم، فالأسئلة بتطلع على المقاس. زي الترزي الشاطر. بس ده بيسلّم في ميعاده.",
    },
  },
  "interview-ai": {
    title: { en: "First floor: AI", ar: "الدور الأول: الـ AI" },
    say: {
      en: "Five questions, and the difficulty runs from 1 to 5. Answer well, and the next one is harder. The clever name for that is adaptive. My mother-in-law has done it for years.",
      ar: "خمس أسئلة، والصعوبة من 1 لـ 5. جاوبت حلو؟ اللي بعده أصعب. اسمها الشيك adaptive. حماتي شغالة بيها من زمان.",
    },
  },
  "interview-service": {
    title: { en: "Second floor: service", ar: "الدور التاني: الخدمة" },
    say: {
      en: "A signed key lets you in, your session is kept, and every past interview stays in the book. No key, no entry. Not even if you know the owner. I tried.",
      ar: "مفتاح موقّع يدخّلك، وجلستك محفوظة، وكل مقابلة قديمة مكتوبة في الدفتر. من غير المفتاح مفيش دخول. حتى لو قلتله: إنت مش عارف أنا ابن مين؟",
    },
  },
  "interview-interface": {
    title: { en: "Top floor: interface", ar: "آخر دور: الواجهة" },
    say: {
      en: "The interview on this wall, the results beside it, and a PDF report to take home. 138 automated tests keep an eye on all of it. There weren't that many people at my wedding.",
      ar: "المقابلة على الحيطة، والنتايج جنبها، وتقرير PDF تاخده معاك وإنت مروّح. ووراهم 138 اختبار أوتوماتيك. فرحي ماكانش فيه العدد ده.",
    },
  },

  // Academy -----------------------------------------------------------------
  "academy-door": {
    title: { en: "Academy", ar: "الأكاديمية" },
    way: {
      en: "Back across. If anyone asks, we're here for the course. And the tea.",
      ar: "نعدّي تاني. لو حد سأل، إحنا جايين الكورس. والشاي.",
    },
    say: {
      en: "The Academy. Abdelrhman doesn't only build things, he teaches people to use them. More than 350 so far. I'm the one at the back, asking when the break is.",
      ar: "الأكاديمية. عبدالرحمن مش بيبني بس، ده بيعلّم الناس كمان. أكتر من 350 واحد لحد دلوقتي. أنا اللي قاعد ورا وبسأل البريك إمتى.",
    },
  },
  "academy-adoption": {
    title: { en: "Ground floor: AI adoption", ar: "الدور الأرضي: إدخال الـ AI" },
    say: {
      en: "SkillsDynamix, since October 2026. He leads AI adoption across the departments, and coaches the staff to use it in their daily work. The hard part isn't the AI. It's getting someone to close their favourite spreadsheet.",
      ar: "SkillsDynamix، من أكتوبر 2026. بيقود استخدام الـ AI في الأقسام، وبيدرّب الموظفين يشتغلوا بيه كل يوم. وأصعب حاجة مش الـ AI. أصعب حاجة تقنع حد يقفل شيت الإكسل بتاعه.",
    },
  },
  "academy-coaching": {
    title: { en: "First floor: coaching", ar: "الدور الأول: التدريب" },
    say: {
      en: "Coaching at Elharefa, part of the DEPI programme, since October 2024. More than 200 trainees, all working toward projects they can freelance with. Round five finished in December 2026, and nobody threw any chalk.",
      ar: "تدريب مع الحريفة، في مبادرة DEPI، من أكتوبر 2024. أكتر من 200 متدرب، كلهم بيجهّزوا مشاريع تنفع للفريلانس. الراوند الخامس خلص في ديسمبر 2026، ومحدش حدف طباشير.",
    },
  },
  "academy-mentoring": {
    title: { en: "Second floor: mentoring", ar: "الدور التاني: المتابعة" },
    say: {
      en: "Mentoring for Udacity's AI learners, since November 2026, after he passed their technical interview. They ask, he answers. I asked what's for lunch. Apparently that isn't machine learning.",
      ar: "Mentor لطلبة الـ AI في Udacity، من نوفمبر 2026، بعد ما عدّى الإنترفيو التقني بتاعهم. هما يسألوا وهو يرد. سألته الغدا إيه، قالي ده مش machine learning.",
    },
  },
  "academy-earlier": {
    title: { en: "Top floor: earlier teaching", ar: "آخر دور: التدريس القديم" },
    say: {
      en: "This is the memory box. These jobs are finished: Eyouth, Arabian Academy and iSchool, until October 2026. More than 20 workshops at iSchool alone. We keep the light low up here. The dust is my department.",
      ar: "ده صندوق الذكريات. شغل خلص خلاص: Eyouth وArabian Academy وiSchool، لحد أكتوبر 2026. أكتر من 20 ورشة في iSchool لوحدها. النور هنا هادي. والتراب ده تخصصي أنا.",
    },
  },

  // Gesture Smart Home ------------------------------------------------------
  "home-door": {
    title: { en: "Gesture Smart Home", ar: "البيت الذكي" },
    way: {
      en: "Now, the smart house. Don't knock. Wave.",
      ar: "البيت الذكي بقى. ماتخبّطش على الباب. شاورله.",
    },
    say: {
      en: "His graduation project, with a team of eight that he led. A ring reads your hand, and the house does as it's told. I shout at my house every day, and nothing.",
      ar: "مشروع تخرجه، مع فريق من 8 كان هو قايده. خاتم بيقرا حركة إيدك، والبيت يسمع الكلام. أنا في بيتي بزعّق، ومحدش بيسمع.",
    },
  },
  "home-sensors": {
    title: { en: "Ground floor: sensors", ar: "الدور الأرضي: الحساسات" },
    say: {
      en: "This ring feels movement on six axes, and sends it out over WebSocket. If the line drops, it connects again by itself. My nephew has never once called back.",
      ar: "الخاتم ده بيحس بالحركة على ست محاور، ويبعتها عن طريق WebSocket. ولو الخط قطع، بيرجع يوصل لوحده. ابن أختي عمره ما عملها.",
    },
  },
  "home-data": {
    title: { en: "First floor: data", ar: "الدور الأول: الداتا" },
    say: {
      en: "300,000 rows of motion, after augmentation. Cleaned, and all put on one scale. That is a lot of waving. My aunt does about that many, saying goodbye at the door.",
      ar: "300 ألف صف حركة، بعد الـ augmentation. متنضفين، ومتظبطين كلهم على مقياس واحد. ده شوير كتير قوي. زي خالتي وهي بتودّعنا على الباب.",
    },
  },
  "home-model": {
    title: { en: "Second floor: model", ar: "الدور التاني: الموديل" },
    say: {
      en: "The first approach reached about 81 percent. The next one, a BiLSTM, reached 95 to 98 on validation data. A Random Forest works beside it. It's the only forest on this street, so be nice to it.",
      ar: "أول طريقة جابت حوالي 81 في المية. اللي بعدها، BiLSTM، جابت من 95 لـ 98 على بيانات التحقق. وجنبه Random Forest. دي الغابة الوحيدة في الشارع، فحافظ عليها.",
    },
  },
  "home-service": {
    title: { en: "Third floor: service", ar: "الدور التالت: الخدمة" },
    say: {
      en: "It reads the hand, writes down what it saw, and tells the house what to do. It was made for people who find a light switch hard to reach. For that, I take my cap off.",
      ar: "بتفهم الحركة، وتسجّل اللي شافته، وتقول للبيت يعمل إيه. ومعمولة للي صعب عليه يوصل لمفتاح النور. ودي بقى أرفعلها الكاب.",
    },
  },
  "home-client": {
    title: { en: "Top floor: client", ar: "آخر دور: الشاشة" },
    say: {
      en: "And here you watch it live: the gesture it read, and how sure it is. I'd love one of these for people who say, I'm five minutes away.",
      ar: "وهنا بتتفرج عليه لايف: الحركة اللي قراها، ومتأكد منها قد إيه. نفسي في واحدة من دي للناس اللي بتقول: أنا على أول الشارع.",
    },
  },

  // Am Sayed's storehouse ---------------------------------------------------
  "storehouse-door": {
    title: { en: "Am Sayed's Storehouse", ar: "مخزن عم سيد" },
    way: {
      en: "Next door is my old friend Sayed. He'll say I owe him a crate. Don't believe him.",
      ar: "جنبه على طول صاحبي عم سيد. هيقولك إن عليا صندوق ليه. ماتصدقوش.",
    },
    say: {
      en: "Am Sayed's storehouse. A free place to learn the ideas in a famous book about databases, Designing Data-Intensive Applications, in everyday Egyptian Arabic. Sayed plays the database. Forty years, and he still counts the boxes out loud.",
      ar: "مخزن عم سيد. مكان ببلاش نتعلم فيه أفكار كتاب مشهور في الداتابيز، اسمه Designing Data-Intensive Applications، بالمصري بتاعنا. وعم سيد هو الداتابيز. أربعين سنة، ولسه بيعد الصناديق بصوت عالي.",
    },
  },
  "storehouse-shelves": {
    title: { en: "Ground floor: 14 crates", ar: "الدور الأرضي: 14 صندوق" },
    say: {
      en: "Fourteen chapters, so fourteen crates, with 63 lessons on top of them. The explanations and drawings are our own. The book stays with the people who wrote it. Ask Sayed for any lesson, and he knows the shelf. I asked him for my umbrella. He said, which year?",
      ar: "14 شابتر، يعني 14 صندوق، وفوقيهم 63 درس. الشرح والرسم من عندنا، والكتاب لأصحابه. اطلب من عم سيد أي درس، يقولك على أنهي رف. طلبت منه شمسيتي، قالي: سنة كام؟",
    },
  },
  "storehouse-chat": {
    title: { en: "Two old friends", ar: "صحاب من زمان" },
    say: chat[0].say,
    turns: chat,
  },
  "storehouse-videos": {
    title: { en: "First floor: 85 episodes", ar: "الدور الأول: 85 حلقة" },
    say: {
      en: "85 short episodes, one small idea in each, and they come out one after another. Watch them all and it takes a little over two hours. My sister says goodbye on the phone for longer than that.",
      ar: "85 حلقة قصيرة، كل حلقة فكرة واحدة صغيرة، وبتنزل واحدة ورا التانية. لو اتفرجت عليهم كلهم، حوالي ساعتين وربع. أختي بتقول مع السلامة في التليفون في أكتر من كده.",
    },
  },
  "storehouse-games": {
    title: { en: "Second floor: games", ar: "الدور التاني: الألعاب" },
    say: {
      en: "Every lesson has a small game, and mistakes are free. For a group there are three big ones. Something breaks, each player sees a different screen, and nobody has the whole story. We do that at home, and we call it dinner.",
      ar: "كل درس معاه لعبة، والغلط فيها ببلاش. وللشلة فيه تلات ألعاب كبار: حاجة بتقع، وكل واحد شايف شاشة غير التاني، ومحدش معاه الحكاية كلها. إحنا في البيت بنلعبها كل يوم، واسمها الغدا.",
    },
  },
  "storehouse-exercises": {
    title: { en: "Top floor: exercises", ar: "آخر دور: التمارين" },
    say: {
      en: "And here you write the code yourself, a Python exercise for every lesson. It runs in the browser and gets checked on the spot, with nothing to install. The last thing I installed was a light bulb. Still going.",
      ar: "وهنا بتكتب الكود بإيدك، تمرين Python لكل درس. بيشتغل في المتصفح ويتصحّح في مكانه، من غير ما تركّب أي حاجة. أنا آخر حاجة ركّبتها كانت لمبة. ولسه منوّرة.",
    },
  },

  // Office ------------------------------------------------------------------
  "office-door": {
    title: { en: "Office", ar: "المكتب" },
    way: {
      en: "And over there, his office. Wipe your feet. They just finished drawing the floor.",
      ar: "وهناك مكتبه. امسح رجلك، الأرض لسه مرسومة.",
    },
    say: {
      en: "This is his office. If you liked what you saw on the way here, this is the door to knock on. Not mine. Mine is a lamp cupboard.",
      ar: "ده مكتبه. لو عجبك اللي شفته في السكة، يبقى ده الباب اللي تخبّط عليه. مش بابي أنا. أنا بابي بتاع دولاب اللمض.",
    },
  },
  "office-desk": {
    title: { en: "Front desk: CV and contact", ar: "الاستقبال: السي في والتواصل" },
    say: {
      en: "The CV is on the desk, and the ways to reach him are on the wall. He's open to forward deployed and AI engineering roles, and to companies that want AI working inside their own team. Tell him the lamp keeper sent you. I don't get anything for it. Tell him anyway.",
      ar: "السي في على المكتب، وطرق التواصل على الحيطة. فاتح لشغل Forward Deployed وAI Engineering، ولأي شركة عايزة AI يشتغل جوه فريقها. قوله عم الفوانيس اللي باعتني. مش هاخد حاجة. بس قوله.",
    },
  },
  "office-certificates": {
    title: { en: "First floor: certificates", ar: "الدور الأول: الشهادات" },
    say: {
      en: "AWS Certified AI Practitioner, 2026. A degree in Computing and Data Science from Alexandria, 2025. And HCIA-AI, from NTI and Huawei, 2024. I have a certificate too. Swimming. Twenty five metres.",
      ar: "AWS Certified AI Practitioner في 2026. وبكالوريوس حاسبات وعلوم بيانات من إسكندرية في 2025. وHCIA-AI من NTI وهواوي في 2024. أنا كمان معايا شهادة. شهادة ميلاد.",
    },
  },

  goodnight: {
    title: { en: "Good night", ar: "تصبح على خير" },
    say: {
      en: "And that's my street. You walked all of it. Well, I walked, you watched. The man who built it works right here, so leave him a word before you go. Good night, and mind the step. There is no step.",
      ar: "وده كان شارعي. مشيته كله. يعني، أنا مشيت وإنت اتفرجت. واللي بناه مكتبه هنا، فسيبله كلمة قبل ما تمشي. تصبح على خير، وخد بالك من السلمة. مفيش سلمة.",
    },
  },
} as const satisfies Record<string, Line>;

export type LineId = keyof typeof script;

/** What a recording is called, without its folder and ending. */
export const recordingName = (id: LineId, way: boolean): string => (way ? `${id}-way` : id);

/** What is said at a stop, one speaker after the other. */
export const turnsOf = (id: LineId, { say, turns }: Line): readonly Turn[] =>
  turns ? turns.filter((turn) => !turn.before || !storehouseOpen) : [{ name: recordingName(id, false), who: "keeper", say }];

/** How long a line stays when there is no voice, in seconds. */
export function readingTime(text: string, language: Language): number {
  const words = text.split(/\s+/).length;
  return Math.max(2.6, 1.1 + words / (language === "ar" ? 2.3 : 2.55));
}
