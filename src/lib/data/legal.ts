export interface LegalDoc {
  slug: 'privacy' | 'terms' | 'risk';
  titleAr: string;
  titleEn: string;
  updatedAr: string;
  updatedEn: string;
  /** Paragraphs: { heading?, body } per locale */
  sectionsAr: { heading?: string; body: string }[];
  sectionsEn: { heading?: string; body: string }[];
}

/**
 * DRAFT legal texts — explicitly marked as needing professional legal
 * review before final publication. No claims of licensing, regulation,
 * guaranteed returns or capital protection are made anywhere.
 */
export const LEGAL_DOCS: LegalDoc[] = [
  {
    slug: 'privacy',
    titleAr: 'سياسة الخصوصية',
    titleEn: 'Privacy Policy',
    updatedAr: 'مسودة أولية',
    updatedEn: 'Initial draft',
    sectionsAr: [
      {
        heading: 'من يجمع بياناتك',
        body: 'Tradexa هي الجهة التي تجمع بياناتك وتعالجها عبر هذه المنصة. للتواصل بشأن بياناتك الشخصية استخدم قنوات التواصل المعلنة في صفحة «تواصل معنا».',
      },
      {
        heading: 'ما نجمعه',
        body: 'نجمع البيانات اللازمة لتشغيل الخدمة: الاسم، البريد الإلكتروني، رقم الهاتف إن أدخلته، وبيانات طلبات الاشتراك والسحب والدعم. كما نحتفظ بسجل مالي وبيانات أداء للحسابات تحت الإدارة تدخلها الإدارة يدويًا.',
      },
      {
        heading: 'ما لا نجمعه أبدًا',
        body: 'لا نطلب أو نخزّن كلمة مرور منصة التداول الخاصة بك، ولا نطلب بيانات بطاقات الدفع أو كلمات المرور البنكية. أي بيانات وجهة سحب (مثل رقم IBAN) تُخزّن للتنسيق الداخلي فقط.',
      },
      {
        heading: 'أساس المعالجة',
        body: 'نعالج بياناتك بناءً على: تنفيذ الاتفاق معك (إدارة الاشتراك والحساب)، الالتزامات القانونية والمحاسبية، والمصلحة المشروعة في تأمين المنصة ومنع إساءة الاستخدام.',
      },
      {
        heading: 'كيف نستخدم البيانات',
        body: 'نستخدم بياناتك لإدارة اشتراكك، ومتابعة أداء حسابك، وتنفيذ طلباتك، والتواصل معك. لا نبيع بياناتك لأي طرف ثالث.',
      },
      {
        heading: 'الطرف الثالث',
        body: 'لا نشارك بياناتك إلا مع مزود الاستضافة والبنية التحتية الضروري لتشغيل المنصة، ومع وسيط التداول في حدود تنسيق إدارة الحساب أو تنفيذ السحب وبتعليمات منك.',
      },
      {
        heading: 'مدة الاحتفاظ',
        body: 'نحتفظ ببيانات حسابك طوال فترة الاشتراك، وبالسجلات المالية للمدد المحاسبية المقررة، ثم نحذفها أو نجهّلها بحيث لا تُنسب إلى شخصك.',
      },
      {
        heading: 'ملفات تعريف الارتباط',
        body: 'نستخدم ملفات تعريف الارتباط الأساسية فقط للحفاظ على جلسة دخولك ولغتك المفضلة. لا نستخدم تتبعًا إعلانيًا أو أدوات تحليل خارجية.',
      },
      {
        heading: 'حماية الحساب',
        body: 'بيانات كل عميل محمية على مستوى قاعدة البيانات بحيث لا يصل إليها إلا صاحبها وفريق الإدارة المخوّل. تُسجَّل العمليات الإدارية الحساسة في سجل تدقيق.',
      },
      {
        heading: 'حقوقك',
        body: 'يمكنك طلب تصحيح بياناتك الشخصية أو حذف حسابك عبر الدعم. قد نحتفظ ببعض السجلات المالية لمدد إحاطة محاسبية.',
      },
      {
        heading: 'التغييرات على هذه السياسة',
        body: 'قد نحدّث هذه السياسة من وقت لآخر؛ يظهر إصدارها أعلى الصفحة، وتُبلَّغ بالتغييرات الجوهرية عبر المنصة.',
      },
      {
        heading: 'حالة النص',
        body: 'هذه سياسة مسودة قابلة للتحديث وتحتاج مراجعة قانونية قبل اعتمادها النهائي.',
      },
    ],
    sectionsEn: [
      {
        heading: 'Who collects your data',
        body: 'Tradexa is the entity that collects and processes your data through this platform. For any question about your personal data, use the contact channels listed on our “Contact us” page.',
      },
      {
        heading: 'What we collect',
        body: 'We collect the data needed to run the service: name, email, optional phone, and your subscription, withdrawal and support requests. Performance and financial records for managed accounts are entered manually by our team.',
      },
      {
        heading: 'What we never collect',
        body: 'We never ask for or store your trading platform password, card data, or banking credentials. Withdrawal destination details (e.g. an IBAN) are stored for coordination only.',
      },
      {
        heading: 'Legal basis',
        body: 'We process your data on the basis of: performing our agreement with you (managing your subscription and account), legal and accounting obligations, and our legitimate interest in securing the platform and preventing abuse.',
      },
      {
        heading: 'How data is used',
        body: 'Your data is used to manage your subscription, track account performance, execute requests and communicate with you. We do not sell your data.',
      },
      {
        heading: 'Third parties',
        body: 'We share your data only with the hosting/infrastructure provider required to operate the platform, and with your trading broker strictly within the scope of coordinating account management or withdrawals and at your instruction.',
      },
      {
        heading: 'Retention',
        body: 'We keep your account data for the life of the subscription and financial records for the applicable accounting retention periods, after which data is deleted or anonymised.',
      },
      {
        heading: 'Cookies',
        body: 'We use only essential cookies to maintain your login session and preferred language. We use no advertising trackers or third-party analytics.',
      },
      {
        heading: 'Account protection',
        body: 'Every client’s data is protected at the database level so only the owner and authorized management can access it. Sensitive admin operations are written to an audit log.',
      },
      {
        heading: 'Your rights',
        body: 'You can request correction of your personal data or account deletion via support. Some financial records may be retained for accounting periods.',
      },
      {
        heading: 'Changes to this policy',
        body: 'We may update this policy from time to time; the current version date appears at the top of the page and material changes are announced through the platform.',
      },
      {
        heading: 'Status of this text',
        body: 'This is a draft policy, subject to change, and requires legal review before final adoption.',
      },
    ],
  },
  {
    slug: 'terms',
    titleAr: 'الشروط والأحكام',
    titleEn: 'Terms of Service',
    updatedAr: 'مسودة أولية',
    updatedEn: 'Initial draft',
    sectionsAr: [
      {
        heading: 'طبيعة الخدمة',
        body: 'نقدّم خدمة إدارة حسابات تداول مع لوحة متابعة. المنصة أداة متابعة وتنسيق؛ أموالك تبقى لدى وسيطك ولا تحتفظ المنصة بأي أموال عملاء.',
      },
      {
        heading: 'الأهلية والمطابقة',
        body: 'يجب أن يكون عمرك 18 عامًا أو أكثر وأن تتمتع بالأهلية القانونية لإبرام الاتفاق. يجب أن تكون الحسابات الخاضعة للإدارة باسمك وبأموال مملوكة لك قانونًا. قد نطلب — أو يطلب الوسيط — مستندات للتحقق من هويتك ومصدر الأموال وفق أنظمة مكافحة غسل الأموال.',
      },
      {
        heading: 'التزاماتك',
        body: 'تلتزم بدقة المعلومات التي تقدمها، وعدم مشاركة بيانات دخولك مع أي طرف، وعدم التدخل في الحساب الخاضع للإدارة بما يتعارض مع الاتفاق المكتوب في اشتراكك.',
      },
      {
        heading: 'الاشتراك والتفعيل',
        body: 'يبدأ الاشتراك بتقديم طلب يُراجع من الإدارة. الموافقة والتفعيل يحدثان بعد استكمال المتطلبات. الضغط على زر الطلب ليس دفعًا ولا تفعيلًا.',
      },
      {
        heading: 'الرسوم',
        body: 'تُحدد رسوم الخدمة في خطة الاشتراك (رسم دوري، حصة أداء، أو مزيج) وتُثبَّت في شروط اشتراكك. رسوم الاشتراك تختلف عن حصة الأداء، ويظهر كل منها منفصلًا في السجل المالي.',
      },
      {
        heading: 'السحب',
        body: 'تقديم طلب سحب عبر المنصة إجراء تنسيقي ولا ينفّذ تحويلًا فوريًا. لا يُعد الطلب مكتملًا إلا بعد تسجيل مرجع التحويل الفعلي من الإدارة.',
      },
      {
        heading: 'البيانات والأداء',
        body: 'تُدخل بيانات الأداء والسجل المالي يدويًا بعد كل جلسة تداول وليست لحظية. تُعرض التقارير الدورية في حسابك.',
      },
      {
        heading: 'لا مشورة استثمارية',
        body: 'كل ما يعرض في المنصة من بيانات وتقارير غرضه المتابعة والإبلاغ، ولا يُعد توصية استثمارية أو دعوة للتداول أو إدارة محفظة بمعزل عن اشتراكك المفعّل.',
      },
      {
        heading: 'الضرائب',
        body: 'أنت وحدك المسؤول عن أي التزامات ضريبية على أرباحك وفق قوانين مقر إقامتك الضريبي.',
      },
      {
        heading: 'حدود المسؤولية',
        body: 'لا تتحمل المنصة مسؤولية خسائر التداول نفسها، ولا التأخير أو الخلل في خدمات الوسيط أو قنوات الاتصال أو الأنظمة العامة، ولا الأضرار غير المباشرة، إلى الحد الذي يسمح به القانون.',
      },
      {
        heading: 'إيقاف أو إنهاء الخدمة',
        body: 'يحق للطرفين إنهاء الاشتراك وفق الإجراءات المعتمدة. قد تُوقف الخدمة مؤقتًا لأسباب تشغيلية مع إشعارك.',
      },
      {
        heading: 'القانون الحاكم والنزاعات',
        body: 'تُفسَّر هذه الشروط وفق قوانين بلد تشغيل المنصة (يُحدد عند الاعتماد النهائي). تُسوّى النزاعات أولًا بالتفاوض الودي، ثم أمام الجهات القضائية المختصة.',
      },
      {
        heading: 'تعديل الشروط',
        body: 'قد نعدّل هذه الشروط بنشر نسخة محدثة على الصفحة، ويسري التعديل بعد إبلاغك بمدة معقولة، ويبقى لك حق الإنهاء قبل سريانه.',
      },
      {
        heading: 'حالة النص',
        body: 'هذه شروط مسودة تحتاج مراجعة قانونية قبل اعتمادها النهائي.',
      },
    ],
    sectionsEn: [
      {
        heading: 'Nature of the service',
        body: 'We provide trading account management with a tracking dashboard. The platform is a tracking and coordination tool; your funds remain with your broker and the platform never holds client funds.',
      },
      {
        heading: 'Eligibility and verification',
        body: 'You must be at least 18 years old and legally capable of entering this agreement. Managed accounts must be in your name and funded with lawfully owned money. We — or your broker — may require identity and source-of-funds documents under anti-money-laundering rules.',
      },
      {
        heading: 'Your obligations',
        body: 'You agree to provide accurate information, keep your login credentials private, and not to interfere with the managed account in ways that conflict with the written terms of your subscription.',
      },
      {
        heading: 'Subscription and activation',
        body: 'A subscription starts by submitting a request that management reviews. Approval and activation happen after requirements are complete. Clicking “submit” is neither a payment nor an activation.',
      },
      {
        heading: 'Fees',
        body: 'Service fees are defined in the plan (periodic fee, performance share, or a mix) and fixed in your subscription terms. Subscription fees differ from performance fees and are shown separately in the ledger.',
      },
      {
        heading: 'Withdrawals',
        body: 'Submitting a withdrawal request through the platform is a coordination action and does not execute an immediate transfer. A request is only complete after management records the actual transfer reference.',
      },
      {
        heading: 'Data and performance',
        body: 'Performance and ledger data are entered manually after each trading session and are not live. Periodic reports appear in your account.',
      },
      {
        heading: 'No investment advice',
        body: 'All data and reports shown in the platform are for tracking and information purposes only and do not constitute investment advice or a solicitation to trade outside an active subscription.',
      },
      {
        heading: 'Taxes',
        body: 'You are solely responsible for any tax obligations on your profits under the laws of your tax residence.',
      },
      {
        heading: 'Limitation of liability',
        body: 'The platform is not liable for trading losses themselves, nor for delays or failures in broker services, communication channels or public systems, nor for indirect damages, to the maximum extent permitted by law.',
      },
      {
        heading: 'Suspension or termination',
        body: 'Either party may end the subscription per approved procedures. The service may be paused temporarily for operational reasons with notice to you.',
      },
      {
        heading: 'Governing law and disputes',
        body: 'These terms are governed by the laws of the platform’s operating jurisdiction (to be fixed upon final adoption). Disputes are first settled by amicable negotiation, then before the competent courts.',
      },
      {
        heading: 'Amendments',
        body: 'We may amend these terms by publishing an updated version; amendments take effect after reasonable notice, and you retain the right to terminate before they apply to you.',
      },
      {
        heading: 'Status of this text',
        body: 'These are draft terms and require legal review before final adoption.',
      },
    ],
  },
  {
    slug: 'risk',
    titleAr: 'الإفصاح عن المخاطر',
    titleEn: 'Risk Disclosure',
    updatedAr: 'مسودة أولية',
    updatedEn: 'Initial draft',
    sectionsAr: [
      {
        heading: 'المخاطر الأساسية',
        body: 'التداول في الذهب والفضة والعقود وما يشبهها من أدوات الرافعة المالية ينطوي على مخاطر عالية جدًا وقد يؤدي إلى خسارة كامل رأس المال أو جزء منه. لا تناسب هذه الأدوات جميع المستثمرين.',
      },
      {
        heading: 'الرافعة والهامش',
        body: 'الرافعة المالية تضخّم الأرباح والخسائر معًا؛ حركة سعرية صغيرة في الاتجاه المعاكس قد تستنفد الهامش وتؤدي إلى تصفية جزئية أو كاملة لمراكز الحساب.',
      },
      {
        heading: 'التقلب وفجوات السعر',
        body: 'الأسواق قد تقفز فجأة عند الأخبار أو افتتاح الجلسات، فتُنفَّذ الأوامر بأسعار أسوأ من المتوقع، وقد يوقف الوسيط التداول أو يفرض قيودًا على الهامش في فترات الاضطراب.',
      },
      {
        heading: 'مخاطر الوسيط والطرف المقابل',
        body: 'أموالك محفوظة لدى وسيط خارجي تخضع لشروطه ووضعه التنظيمي؛ تعطل منصات الوسيط أو إفلاسه أو تغير شروطه خطر واقعي لا تتحكم فيه المنصة.',
      },
      {
        heading: 'مخاطر تشغيلية',
        body: 'بيانات المنصة تُدخل يدويًا وقد تتأخر عن السوق، وقد يقع خطأ إدخال يُصحَّح بقيود عكسية. لا تعتمد أرقام المنصة بديلاً عن كشف الحساب الرسمي من وسيطك.',
      },
      {
        heading: 'مخاطر العملة',
        body: 'الحسابات والقيود بالدولار الأمريكي؛ تحركات سعر الصرف مقابل عملتك المحلية قد تؤثر على القيمة الفعلية لما تودعه أو تسحبه.',
      },
      {
        heading: 'لا ضمانات',
        body: 'لا تضمن المنصة أي أرباح، ولا تضمن حماية رأس المال، ولا تقدم وعودًا بأداء سابق أو مستقبلي. أي أرقام تظهر في المنصة تمثل نتائج مسجلة تاريخيًا تُدخل يدويًا، وليست مؤشرًا على نتائج مستقبلية.',
      },
      {
        heading: 'أموال العملاء',
        body: 'رأس المال الخاص بك يبقى في حسابك لدى وسيط التداول. المنصة لا تحتفظ بأموال العملاء ولا تنفذ تحويلات مالية بنفسها؛ طلبات السحب تنسّق عبر الإدارة وتنفّذ عبر وسيطك أو البنك.',
      },
      {
        heading: 'قراراتك',
        body: 'القرار بفتح حساب أو استخدام الخدمة قرارك وقرارك فقط، ويجب أن تطلب المشورة المستقلة إن لم تكن قادرًا على تحمل المخاطر.',
      },
      {
        heading: 'حالة النص',
        body: 'هذا إفصاح مسودة تحتاج مراجعة قانونية وفق أسواق تشغيلك قبل اعتماده النهائي.',
      },
    ],
    sectionsEn: [
      {
        heading: 'Core risks',
        body: 'Trading gold, silver, contracts and other leveraged instruments carries a very high level of risk and can result in the loss of all or part of your capital. These instruments are not suitable for every investor.',
      },
      {
        heading: 'Leverage and margin',
        body: 'Leverage magnifies both gains and losses; a small adverse price move can exhaust margin and trigger partial or full liquidation of account positions.',
      },
      {
        heading: 'Volatility and price gaps',
        body: 'Markets can gap on news or session opens, causing executions at worse-than-expected prices, and brokers may halt trading or impose margin restrictions during turbulence.',
      },
      {
        heading: 'Broker and counterparty risk',
        body: 'Your funds sit with an external broker subject to its own terms and regulatory standing; broker outages, insolvency or changed terms are real risks outside the platform’s control.',
      },
      {
        heading: 'Operational risks',
        body: 'Platform data is entered manually, may lag the market, and entry errors can occur and are corrected via reversal entries. Never treat platform figures as a substitute for your broker’s official statement.',
      },
      {
        heading: 'Currency risk',
        body: 'Accounts and ledger entries are in US dollars; exchange-rate movements against your local currency can affect the real value of what you deposit or withdraw.',
      },
      {
        heading: 'No guarantees',
        body: 'The platform guarantees no profits, no capital protection and makes no promises about past or future performance. Any figures shown represent manually recorded historical results, not an indicator of future outcomes.',
      },
      {
        heading: 'Client funds',
        body: 'Your capital remains in your account with your trading broker. The platform does not hold client funds and does not execute transfers itself; withdrawal requests are coordinated by management and executed via your broker or bank.',
      },
      {
        heading: 'Your decision',
        body: 'Opening an account and using the service is entirely your decision; seek independent advice if you cannot bear the risks.',
      },
      {
        heading: 'Status of this text',
        body: 'This is a draft disclosure requiring legal review for your operating markets before final adoption.',
      },
    ],
  },
];
