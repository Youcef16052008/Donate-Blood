import { showType } from "@/lib/blood";
import { arPlural, frPlural, type Locale } from "@/lib/locale";
import type { AlertPayload } from "@/db/schema";

/** Shared vocabulary. Copy that belongs to one screen lives next to that screen. */
const ar = {
  brand: "حياة DZ",
  component: { whole_blood: "دم كامل", platelets: "صفائح دموية", plasma: "بلازما" },
  stock: { critical: "حرج", low: "منخفض", stable: "مستقر" },
  facility: { cts: "مركز نقل الدم", chu: "مستشفى جامعي", eph: "مستشفى عمومي", ehs: "مؤسسة متخصصة", clinic: "عيادة" },
  orgType: {
    hospital_cts: "مستشفى أو مركز نقل دم",
    association: "جمعية",
    youth_club: "نادٍ شبابي أو جامعي",
    red_crescent: "لجنة محلية للهلال الأحمر",
    mosque: "مسجد",
  },
  role: { citizen: "متبرّع", org_admin: "مشرف نادٍ أو جمعية", hospital_admin: "منسّق مستشفى", super_admin: "إدارة المنصة" },
  caseStatus: { open: "مفتوحة", fulfilled: "اكتملت", expired: "انتهت مدتها", cancelled: "أُغلقت" },
  pledge: { on_the_way: "في الطريق", arrived: "وصل إلى المركز", completed: "تبرّع", cancelled: "ألغى" },
  verified: "موثّقة",
  community: "من المجتمع",
  bags: (n: number) => arPlural(n, "كيس واحد", "كيسان", "أكياس", "كيسًا"),
  donors: (n: number) => (n === 0 ? "لا متبرّعين" : arPlural(n, "متبرّع واحد", "متبرّعان", "متبرّعين", "متبرّعًا")),
  cases: (n: number) => (n === 0 ? "لا حالات" : arPlural(n, "حالة واحدة", "حالتان", "حالات", "حالة")),
  km: (n: number) => `${n} كم`,
  save: "حفظ",
  cancel: "إلغاء",
  close: "إغلاق",
  back: "رجوع",
  retry: "أعد المحاولة",
  signIn: "دخول",
  allWilayas: "كل الولايات",
  wilaya: "الولاية",
  chooseWilaya: "اختر الولاية",
  bloodType: "زمرة الدم",
  queued: "محفوظ على هاتفك. سيُرسل فور عودة الشبكة.",
  errors: {
    network: "لا يوجد اتصال. تحقق من الشبكة ثم أعد المحاولة.",
    unauthorized: "سجّل الدخول للمتابعة.",
    forbidden: "حسابك لا يملك صلاحية هذا الإجراء.",
    not_found: "لم نجد ما تبحث عنه. ربما أُغلق أو حُذف.",
    invalid: "بعض الحقول ناقصة أو غير صحيحة.",
    phone_invalid: "أدخل رقم هاتف جزائري يبدأ بـ 05 أو 06 أو 07.",
    otp_wrong: "الرمز غير صحيح. تحقق منه وأعد المحاولة.",
    otp_expired: "انتهت صلاحية الرمز. اطلب رمزًا جديدًا.",
    otp_rate: "طلبت رموزًا كثيرة. انتظر عشر دقائق ثم أعد المحاولة.",
    sms_failed: "تعذّر إرسال الرسالة القصيرة. أعد المحاولة بعد قليل.",
    sms_unavailable: "خدمة الرسائل القصيرة غير مفعّلة حاليًا. استعمل الدخول بحساب Google.",
    cooldown: "تبرّعت مؤخرًا. جسمك يحتاج وقتًا قبل التبرّع القادم.",
    case_closed: "أُغلقت هذه الحالة أو اكتملت.",
    case_full: "اكتملت كل الأكياس المطلوبة. لا يمكن تأكيد تبرّع إضافي.",
    conflict: "اكتملت الحالة أو انتهت أثناء عدم الاتصال، فلم يُرسل الإجراء المحفوظ.",
    own_case: "لا يمكنك التبرّع لطلب نشرته بنفسك.",
    pledged_elsewhere: "أنت في الطريق إلى حالة أخرى. ألغها أولًا إن غيّرت رأيك.",
    profile_missing: "أكمل ملفك أولًا.",
    incompatible: "زمرتك لا تتوافق مع هذه الحالة.",
    too_many_cases: "وصلت إلى الحد: ثلاثة طلبات في 24 ساعة.",
    file_type: "الملف يجب أن يكون صورة أو PDF.",
    file_size: "الملف أكبر من 5 ميغابايت.",
    already_applied: "لديك طلب انضمام قيد المراجعة.",
    drive_closed: "انتهت هذه الحملة.",
    ticket_unknown: "هذا الرمز لا يخص هذه الحملة.",
    drive_dates: "يجب أن تنتهي الحملة بعد بدايتها.",
    demo_locked: "هذا حساب تجريبي مشترك، لا يمكن حذفه. جرّب الحذف بحساب تنشئه برقم هاتف.",
    server: "حدث خلل عندنا. أعد المحاولة بعد قليل.",
  } as Record<string, string>,
};

type Common = typeof ar;

const fr: Common = {
  brand: "HayatDZ",
  component: { whole_blood: "Sang total", platelets: "Plaquettes", plasma: "Plasma" },
  stock: { critical: "Critique", low: "Faible", stable: "Stable" },
  facility: { cts: "CTS", chu: "CHU", eph: "Hôpital public", ehs: "Établissement spécialisé", clinic: "Clinique" },
  orgType: {
    hospital_cts: "Hôpital ou CTS",
    association: "Association",
    youth_club: "Club de jeunes ou universitaire",
    red_crescent: "Comité local du Croissant-Rouge",
    mosque: "Mosquée",
  },
  role: { citizen: "Donneur", org_admin: "Responsable de club", hospital_admin: "Coordinateur hospitalier", super_admin: "Équipe HayatDZ" },
  caseStatus: { open: "Ouverte", fulfilled: "Couverte", expired: "Expirée", cancelled: "Clôturée" },
  pledge: { on_the_way: "En route", arrived: "Arrivé au centre", completed: "A donné", cancelled: "Annulé" },
  verified: "Vérifiée",
  community: "Communauté",
  bags: (n) => frPlural(n, "poche", "poches"),
  donors: (n) => (n === 0 ? "Aucun donneur" : frPlural(n, "donneur", "donneurs")),
  cases: (n) => (n === 0 ? "Aucun cas" : `${n} cas`),
  km: (n) => `${n} km`,
  save: "Enregistrer",
  cancel: "Annuler",
  close: "Fermer",
  back: "Retour",
  retry: "Réessayer",
  signIn: "Connexion",
  allWilayas: "Toutes les wilayas",
  wilaya: "Wilaya",
  chooseWilaya: "Choisissez la wilaya",
  bloodType: "Groupe sanguin",
  queued: "Enregistré sur votre téléphone. Envoi dès le retour du réseau.",
  errors: {
    network: "Pas de connexion. Vérifiez le réseau puis réessayez.",
    unauthorized: "Connectez-vous pour continuer.",
    forbidden: "Votre compte n'a pas accès à cette action.",
    not_found: "Introuvable. Le cas a peut-être été clôturé.",
    invalid: "Certains champs sont vides ou incorrects.",
    phone_invalid: "Entrez un numéro algérien commençant par 05, 06 ou 07.",
    otp_wrong: "Code incorrect. Vérifiez-le et réessayez.",
    otp_expired: "Ce code a expiré. Demandez-en un nouveau.",
    otp_rate: "Trop de codes demandés. Réessayez dans dix minutes.",
    sms_failed: "Le SMS n'est pas parti. Réessayez dans un instant.",
    sms_unavailable: "Le service SMS n'est pas activé pour le moment. Utilisez la connexion Google.",
    cooldown: "Vous avez donné récemment. Votre corps a besoin de temps avant le prochain don.",
    case_closed: "Ce cas est clôturé ou déjà couvert.",
    case_full: "Toutes les poches demandées sont couvertes. Impossible de confirmer un don supplémentaire.",
    conflict: "Le cas était déjà couvert ou clos hors ligne : l'action en attente n'a pas été envoyée.",
    own_case: "Vous ne pouvez pas répondre à votre propre demande.",
    pledged_elsewhere: "Vous êtes déjà en route vers un autre cas. Annulez-le d'abord si vous changez d'avis.",
    profile_missing: "Complétez d'abord votre profil.",
    incompatible: "Votre groupe n'est pas compatible avec ce cas.",
    too_many_cases: "Limite atteinte : trois demandes par 24 heures.",
    file_type: "Le fichier doit être une image ou un PDF.",
    file_size: "Le fichier dépasse 5 Mo.",
    already_applied: "Vous avez déjà une demande en cours d'examen.",
    drive_closed: "Cette collecte est terminée.",
    ticket_unknown: "Ce code n'appartient pas à cette collecte.",
    drive_dates: "La collecte doit se terminer après son début.",
    demo_locked: "Compte de démonstration partagé, il ne peut pas être supprimé. Essayez avec un compte créé par numéro.",
    server: "Un problème est survenu de notre côté. Réessayez dans un instant.",
  },
};

const en: typeof ar = { ...fr };
export const common: Record<Locale, Common> = { ar, fr, en };

export const errorText = (locale: Locale, code: string) => common[locale].errors[code] ?? common[locale].errors.server;

/** One wording for the inbox and for the push notification. */
export function alertText(locale: Locale, kind: string, p: AlertPayload): { title: string; body: string } {
  const isAr = locale === "ar";
  const isEn = locale === "en";
  const type = p.bloodType ? showType(p.bloodType) : "";
  const place = isAr ? (p.placeAr ?? "") : (p.placeFr ?? p.placeAr ?? "");
  const org = isAr ? (p.orgAr ?? "") : (p.orgFr ?? p.orgAr ?? "");
  const km = p.km ?? 0;
  switch (kind) {
    case "case_match":
      return isAr
        ? { title: `مطلوب ${type} على بعد ${km} كم`, body: `${place}. زمرتك متوافقة. هل يمكنك الذهاب؟` }
        : { title: `${type} demandé à ${km} km`, body: `${place}. Votre groupe est compatible. Pouvez-vous y aller ?` };
    case "pledge_new":
      return isAr
        ? { title: "متبرّع في الطريق إليكم", body: `${place}. تابع العدّاد من صفحة الطلب.` }
        : { title: "Un donneur est en route", body: `${place}. Suivez le compteur sur la page du cas.` };
    case "pledge_arrived":
      return isAr
        ? { title: "وصل متبرّع إلى المركز", body: `${place}. أكّد التبرّع بعد انتهائه.` }
        : { title: "Un donneur est arrivé au centre", body: `${place}. Confirmez le don une fois terminé.` };
    case "donation_confirmed":
      return isAr
        ? { title: "تأكّد تبرّعك. شكرًا لك", body: "أوقفنا تنبيهاتك إلى أن يصبح جسمك جاهزًا من جديد." }
        : { title: "Votre don est confirmé. Merci", body: "Vos alertes sont en pause jusqu'à votre prochain don possible." };
    case "message":
      return isAr ? { title: "رسالة جديدة", body: p.textAr ?? "" } : { title: "Nouveau message", body: p.textFr ?? "" };
    case "case_to_verify":
      return isAr
        ? { title: `حالة جديدة تنتظر توثيقكم: ${type}`, body: `${place}. اطّلعوا على الوصفة ووثّقوها ليتّسع النداء.` }
        : {
            title: `Un cas attend votre vérification : ${type}`,
            body: `${place}. Lisez le bon de sang et validez-le pour élargir l'appel.`,
          };
    case "case_verified":
      return isAr
        ? { title: "وُثّق طلبك", body: `بواسطة ${org}. يتّسع نطاق التنبيه الآن تلقائيًا.` }
        : { title: "Votre demande est vérifiée", body: `Par ${org}. Le rayon d'alerte s'élargit maintenant automatiquement.` };
    case "case_rejected":
      return isAr
        ? { title: "لم يُوثّق طلبك", body: "أضف صورة أوضح لوصفة الدم من صفحة الطلب." }
        : { title: "Demande non vérifiée", body: "Ajoutez une photo plus nette du bon de sang depuis la page du cas." };
    case "case_fulfilled":
      return isAr
        ? { title: "اكتملت كل الأكياس", body: `${place}. شكرًا لكل من تحرّك.` }
        : { title: "Toutes les poches sont couvertes", body: `${place}. Merci à tous ceux qui se sont déplacés.` };
    case "donor_released":
      return isAr
        ? { title: "لا داعي للتنقّل، شكرًا لك", body: `${place}: لم تعد هناك حاجة إلى كيس إضافي. حالات أخرى تنتظر زمرتك.` }
        : {
            title: "Plus besoin de vous déplacer, merci",
            body: `${place} : plus aucune poche ne manque. D'autres cas attendent votre groupe.`,
          };
    case "case_expiring":
      return isAr
        ? { title: "طلبك ينتهي قريبًا", body: "هل ما زلتم بحاجة إلى دم؟ جدّده بلمسة واحدة." }
        : { title: "Votre demande expire bientôt", body: "Toujours besoin de sang ? Renouvelez-la d'un geste." };
    case "org_approved":
      return isAr
        ? { title: "قُبل انضمام مؤسستك", body: `${org}. مكتب العمل جاهز لك.` }
        : { title: "Votre organisation est vérifiée", body: `${org}. Votre espace de travail est prêt.` };
    case "org_rejected":
      return isAr
        ? { title: "لم يُقبل طلب الانضمام", body: `${org}. أعد الإرسال بوثيقة أوضح.` }
        : { title: "Demande d'adhésion refusée", body: `${org}. Renvoyez un document plus lisible.` };
    default:
      return isAr ? { title: "نداء وطني", body: p.textAr ?? "" } : { title: "Appel national", body: p.textFr ?? "" };
  }
}
