/* CODE 7 full-screen episode data — season 1 (rollout 2026-12-11, Mohamed «كمل باقي الحلقات زي الحلقة الأولى»).
   its frame temporarily points at the base frame (scene stays, caption+voice
   carry it) until that one frame is generated. Do not precache a missing file. */
window.C7FS_DATA = Object.assign(window.C7FS_DATA || {}, {
  s1e2: { know: 'المساعدة بالاحتياج… مش بالاسم ولا بالواسطة.', dec: [
    { base: 'assets/scenes/fs/s1e2-d1-base.webp', vol: { x: .16, y: .48 }, opts: [
      { x: .42, y: .40, dy: -46, label: 'أسيبه يعدي قبل الكل', say: 'أسيبه يعدي عشان ما أخسرش دعم المسؤول.', cap: 'الطابور فقد ثقته', frame: 'assets/scenes/fs/s1e2-d1-r0.webp' },
      { x: .16, y: .58, dy: 34, label: 'أوضح إن الدور للكل', say: 'الدور للكل، ونفس النظام لأي حد.', cap: 'رجع وقف في الدور', frame: 'assets/scenes/fs/s1e2-d1-r1.webp' },
      { x: .70, y: .54, dy: 30, label: 'أرفض بعصبية قدام الناس', say: 'لأ! مش هتعدي، وامشي من هنا!', cap: 'العصبية كسرت صورتنا', frame: 'assets/scenes/fs/s1e2-d1-r2.webp' }
    ]},
    { base: 'assets/scenes/fs/s1e2-d2-base.webp', vol: { x: .82, y: .46 }, opts: [
      { x: .24, y: .52, dy: -30, label: 'الدور دور، ماحدش يتقدم', say: 'الدور دور، ماحدش يتقدم على حد.', cap: 'فضلن في الشمس', frame: 'assets/scenes/fs/s1e2-d2-r0.webp' },
      { x: .82, y: .58, dy: 30, label: 'أقدّم الأضعف وأوضح ليه', say: 'الأولوية للفئات الأضعف، وهوضح للناس ليه.', cap: 'قعدن في الضل مرتاحات', frame: 'assets/scenes/fs/s1e2-d2-r1.webp' },
      { x: .50, y: .40, label: 'أوقف التوزيع وأروح أسأل', say: 'أوقف التوزيع كله وأروح أسأل.', cap: 'الكل فضل مستني', frame: 'assets/scenes/fs/s1e2-d2-r2.webp' }
    ]},
    { base: 'assets/scenes/fs/s1e2-d3-base.webp', vol: { x: .52, y: .44 }, opts: [
      { x: .24, y: .50, dy: 36, label: 'أتجاهل السؤال', say: 'مش هرد على حد.', cap: 'الشك كبر بين الناس', frame: 'assets/scenes/fs/s1e2-d3-r0.webp' },
      { x: .52, y: .56, dy: 44, label: 'أشرح: المساعدة بالاحتياج', say: 'المساعدة للكل حسب الاحتياج، من غير أي تمييز.', cap: 'فهموا… وهديت النفوس', frame: 'assets/scenes/fs/s1e2-d3-r1.webp' },
      { x: .82, y: .52, dy: -36, label: 'أقوله اسأل المسؤول', say: 'اسأل المسؤول، مش شغلي.', cap: 'مشيوا من غير إجابة', frame: 'assets/scenes/fs/s1e2-d3-r2.webp' }
    ]}
  ] },
  s1e3: { know: 'سلسلة النجاة: أمّن، اتصل ١٢٣، اضغط، وأنعش.', dec: [
    { base: 'assets/scenes/fs/s1e3-d1-base.webp', vol: { x: .30, y: .76 }, opts: [
      { x: .80, y: .80, dy: 30, label: 'أجري على أقرب مصاب', say: 'أجري على أقرب مصاب على طول.', cap: 'جري من غير تقييم', frame: 'assets/scenes/fs/s1e3-d1-r0.webp' },
      { x: .30, y: .84, dy: 52, label: 'أأمّن المكان وأقيّم الخطر', say: 'أوقف بعيد، أشغل الإشارات، ألبس السترة، وأقيّم الخطر.', cap: 'أمّنا… وبعدين اتحركنا', frame: 'assets/scenes/fs/s1e3-d1-r1.webp' },
      { x: .55, y: .70, dy: -52, label: 'أسيب الأهالي يتصرفوا', say: 'أطلب من الأهالي يتصرفوا وأستنى.', cap: 'الفوضى سبقتنا', frame: 'assets/scenes/fs/s1e3-d1-r2.webp' }
    ]},
    { base: 'assets/scenes/fs/s1e3-d2-base.webp', vol: { x: .42, y: .52 }, opts: [
      { x: .52, y: .68, dy: 40, label: 'أرفع القماشة أشوف النزيف', say: 'أرفع القماشة كل شوية أشوف النزيف وقف ولا لأ.', cap: 'كل رفع… نزيف جديد', frame: 'assets/scenes/fs/s1e3-d2-r0.webp' },
      { x: .42, y: .54, dy: -40, label: 'ضغط قوي ومستمر', say: 'ضغط مباشر وقوي ومستمر، وأضيف فوقه لو اتبلل.', cap: 'الضغط مسك النزيف', frame: 'assets/scenes/fs/s1e3-d2-r1.webp' },
      { x: .80, y: .62, dy: -30, label: 'أديه مياه ويرتاح', say: 'أديه مياه ويرتاح شوية.', cap: 'ضعف… والنزيف شغال', frame: 'assets/scenes/fs/s1e3-d2-r2.webp' }
    ]},
    { base: 'assets/scenes/fs/s1e3-d3-base.webp', vol: { x: .34, y: .64 }, opts: [
      { x: .52, y: .80, dy: 30, label: 'أنقله لمكان تاني الأول', say: 'أنقله لمكان تاني الأول.', cap: 'اتنقل من غير إنعاش', frame: 'assets/scenes/fs/s1e3-d3-r0.webp' },
      { x: .34, y: .66, dy: -86, label: 'أتصل ١٢٣ وأبدأ الضغطات', say: 'أطلب الإسعاف ١٢٣، وأبدأ ضغطات الصدر، وأطلب جهاز الصدمات.', cap: 'الضغطات بدأت في وقتها', frame: 'assets/scenes/fs/s1e3-d3-r1.webp' },
      { x: .74, y: .68, dy: 14, label: 'أستنى الإسعاف ساكت', say: 'أستنى الإسعاف من غير ما أعمل حاجة.', cap: 'كل ثانية بتفرق', frame: 'assets/scenes/fs/s1e3-d3-r2.webp' }
    ]}
  ] },
  s1e4: { know: 'الحرق: مياه جارية عشرين دقيقة… وبعدين المستشفى.', dec: [
    { base: 'assets/scenes/fs/s1e4-d1-base.webp', vol: { x: .62, y: .36 }, opts: [
      { x: .30, y: .52, dy: -36, label: 'معجون أسنان أو زبدة', say: 'أحط معجون أسنان أو زبدة على الحرق.', cap: 'المعجون زوّد الأذى', frame: 'assets/scenes/fs/s1e4-d1-r0.webp' },
      { x: .62, y: .58, dy: 40, label: 'مياه جارية ٢٠ دقيقة', say: 'مياه جارية باردة، مش تلج، لمدة عشرين دقيقة.', cap: 'المياه برّدت الحرق', frame: 'assets/scenes/fs/s1e4-d1-r1.webp' },
      { x: .84, y: .44, dy: -30, label: 'أفقع الفقاعات عشان يخف', say: 'أفقع الفقاعات عشان يخف بسرعة.', cap: 'خاف وشد إيده', frame: 'assets/scenes/fs/s1e4-d1-r2.webp' }
    ]},
    { base: 'assets/scenes/fs/s1e4-d2-base.webp', vol: { x: .78, y: .48 }, opts: [
      { x: .40, y: .54, dy: -34, label: 'أشد الهدوم بسرعة', say: 'أشد الهدوم بسرعة وخلاص.', cap: 'الشد وجّعه أكتر', frame: 'assets/scenes/fs/s1e4-d2-r0.webp' },
      { x: .78, y: .60, dy: 66, label: 'أقص حوالين الملتصق', say: 'أقص حوالين الملتصق، وأشيل الساعة والخاتم، وأغطي بقماش نظيف.', cap: 'اتغطى… وهدي', frame: 'assets/scenes/fs/s1e4-d2-r1.webp' },
      { x: .18, y: .46, dy: -34, label: 'أسيب الساعة والخاتم', say: 'أسيب الساعة والخاتم مكانهم.', cap: 'التورم ضغط على إيده', frame: 'assets/scenes/fs/s1e4-d2-r2.webp' }
    ]},
    { base: 'assets/scenes/fs/s1e4-d3-base.webp', vol: { x: .48, y: .60 }, opts: [
      { x: .20, y: .66, dy: 34, label: 'كفاية تبريد وبيته أحسن', say: 'كفاية تبريد، وبيته أحسن له.', cap: 'مشي لوحده بيعيط', frame: 'assets/scenes/fs/s1e4-d3-r0.webp' },
      { x: .48, y: .54, dy: -44, label: 'تبريد وبعدين المستشفى', say: 'تبريد، وبعدين نقله لمستشفى.', cap: 'في الطريق للمستشفى', frame: 'assets/scenes/fs/s1e4-d3-r1.webp' },
      { x: .80, y: .56, dy: 30, label: 'مرهم وأمشي', say: 'أحط عليه مرهم وأمشي.', cap: 'اتساب لوحده بيعيط', frame: 'assets/scenes/fs/s1e4-d3-r2.webp' }
    ]}
  ] },
  s1e5: { know: 'ضربة الشمس طارئ: برّد بسرعة واطلب الإسعاف.', dec: [
    { base: 'assets/scenes/fs/s1e5-d1-base.webp', vol: { x: .24, y: .48 }, opts: [
      { x: .24, y: .58, dy: 36, label: 'أشربه مياه بالعافية', say: 'أعطيه مياه يشربها بالقوة.', cap: 'شرق وكح جامد', frame: 'assets/scenes/fs/s1e5-d1-r0.webp' },
      { x: .50, y: .46, dy: -42, label: 'ضل وتبريد وإسعاف فورًا', say: 'أنقله لضل، أبرّد جسمه كله بالمياه وأهوّي عليه، وأطلب الإسعاف فورًا.', cap: 'التبريد بدأ فورًا', frame: 'assets/scenes/fs/s1e5-d1-r1.webp' },
      { x: .78, y: .54, dy: 30, label: 'أسيبه يرتاح ربع ساعة', say: 'أسيبه يرتاح ربع ساعة.', cap: 'وقع في الشمس لوحده', frame: 'assets/scenes/fs/s1e5-d1-r2.webp' }
    ]},
    { base: 'assets/scenes/fs/s1e5-d2-base.webp', vol: { x: .36, y: .46 }, opts: [
      { x: .36, y: .56, dy: 38, label: 'ضل وسوائل وأراقبه', say: 'أديه ضل وسوائل ومحلول إماهة، وأراقبه.', cap: 'شرب وبدأ يفوق', frame: 'assets/scenes/fs/s1e5-d2-r0.webp' },
      { x: .66, y: .50, dy: -38, label: 'أخليه يكمل السباق', say: 'أخليه يكمل السباق.', cap: 'رجع يجري وهو دايخ', frame: 'assets/scenes/fs/s1e5-d2-r1.webp' },
      { x: .84, y: .62, dy: 28, label: 'أديه قهوة', say: 'أديه قهوة تفوقه.', cap: 'القهوة ما فوّقتهوش', frame: 'assets/scenes/fs/s1e5-d2-r2.webp' }
    ]},
    { base: 'assets/scenes/fs/s1e5-d3-base.webp', vol: { x: .66, y: .52 }, opts: [
      { x: .22, y: .54, dy: -38, label: 'أساعده بالعافية', say: 'أساعده بالعافية غصب عنه.', cap: 'قاوم واتعصب', frame: 'assets/scenes/fs/s1e5-d3-r0.webp' },
      { x: .66, y: .62, dy: 40, label: 'أعرّف نفسي وأسأل موافقته', say: 'أنا من الهلال الأحمر، الخدمة مجانية… تسمح أساعدك؟', cap: 'وافق وشرب المياه', frame: 'assets/scenes/fs/s1e5-d3-r1.webp' },
      { x: .48, y: .40, label: 'أمشي من غير كلام', say: 'أمشي من غير ما أقول حاجة.', cap: 'اتساب تعبان لوحده', frame: 'assets/scenes/fs/s1e5-d3-r2.webp' }
    ]}
  ] },
  s1e6: { know: 'الكرامة والسرية والحياد… دي مدونة سلوكنا.', dec: [
    { base: 'assets/scenes/fs/s1e6-d1-base.webp', vol: { x: .46, y: .52 }, opts: [
      { x: .18, y: .50, dy: -38, label: 'أسيبه يصوّر وينشر', say: 'أسيبه، ده بيعرّف الناس بالهلال.', cap: 'غطى وشه من الكسوف', frame: 'assets/scenes/fs/s1e6-d1-r0.webp' },
      { x: .46, y: .62, dy: 40, label: 'أوقفه ويمسح الصورة', say: 'وقف وامسح… الكرامة والخصوصية أهم.', cap: 'مسحها… والمصاب ارتاح', frame: 'assets/scenes/fs/s1e6-d1-r1.webp' },
      { x: .78, y: .56, dy: -34, label: 'أصوّر أنا كمان', say: 'أصوّر أنا كمان من زاوية أحسن.', cap: 'كاميرتين على وجعه', frame: 'assets/scenes/fs/s1e6-d1-r2.webp' }
    ]},
    { base: 'assets/scenes/fs/s1e6-d2-base.webp', vol: { x: .66, y: .50 }, opts: [
      { x: .26, y: .52, dy: 16, label: 'أديه رقم تليفونها', say: 'أديه الرقم عشان يطمّن عليها.', cap: 'بياناتها بقت مع غريب', frame: 'assets/scenes/fs/s1e6-d2-r0.webp' },
      { x: .66, y: .60, dy: 38, label: 'أرفض وأبلّغ المتابعة', say: 'أرفض… ولو لازم تواصل، يبقى رسمي عن طريق فريق المتابعة.', cap: 'السرية اتحفظت', frame: 'assets/scenes/fs/s1e6-d2-r1.webp' },
      { x: .48, y: .34, dy: -56, label: 'أديه نص الرقم', say: 'أديه نص الرقم وخلاص.', cap: 'لا سرية ولا فايدة', frame: 'assets/scenes/fs/s1e6-d2-r2.webp' }
    ]},
    { base: 'assets/scenes/fs/s1e6-d3-base.webp', vol: { x: .26, y: .56 }, opts: [
      { x: .52, y: .44, label: 'أوافق وأظهر بالزي', say: 'أوافق عشان خاطر المسؤول.', cap: 'الزي بقى في الدعاية', frame: 'assets/scenes/fs/s1e6-d3-r0.webp' },
      { x: .26, y: .66, dy: 36, label: 'أعتذر وأرجع للقيادة', say: 'أعتذر بهدوء… الحياد والاستقلال يمنعوني، وهرجع للقيادة.', cap: 'رجعنا لشغلنا الحقيقي', frame: 'assets/scenes/fs/s1e6-d3-r1.webp' },
      { x: .78, y: .56, dy: -36, label: 'أحضر من غير الزي', say: 'أحضر بس من غير الزي.', cap: 'الحياد ما بيتلبسش ويتقلع', frame: 'assets/scenes/fs/s1e6-d3-r2.webp' }
    ]}
  ] }
});
