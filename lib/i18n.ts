import type { Locale } from "@/lib/types";

const messages = {
  en: {
    ok: "OK",
    continue: "Continue",
    back: "Back",
    sending: "Sending…",
    required: "This question is required.",
    invalidEmail: "Enter a valid email address.",
    invalidPhone: "Enter a valid phone number.",
    invalidNumber: "Enter a valid number.",
    invalidDate: "Choose a valid date.",
    chooseOne: "Choose an option to continue.",
    chooseAtLeastOne: "Choose at least one option.",
    yes: "Yes",
    no: "No",
    hintText: "Press Enter ↵",
    hintLong: "Press ⌘ or Ctrl + Enter",
    hintChoice: "Press A, B, C… or click an option",
    hintMulti: "Press A, B, C… to toggle, then Enter",
    hintYesNo: "Press Y for yes or N for no",
    hintRating: "Press 1 to 5",
    hintScale: "Press 0 to 9, or click 10",
    hintDate: "Press Enter ↵",
    hintDropdown: "Choose an option, then Enter",
    hintStatement: "Press Enter ↵",
    selectPlaceholder: "Select an option",
    thanksFallbackTitle: "Thank you",
    thanksFallbackMessage: "Your response has been recorded.",
    saveFailed: "We couldn't save your response. Please try again.",
    unavailable: "This form is not available.",
    questionOf: "Question {current} of {total}",
    untitled: "Untitled form",
    untitledQuestion: "Untitled question",
    madeWith: "CPForm by IRS",
  },
  es: {
    ok: "OK",
    continue: "Continuar",
    back: "Atrás",
    sending: "Enviando…",
    required: "Esta pregunta es obligatoria.",
    invalidEmail: "Escribe un correo válido.",
    invalidPhone: "Escribe un teléfono válido.",
    invalidNumber: "Escribe un número válido.",
    invalidDate: "Elige una fecha válida.",
    chooseOne: "Elige una opción para continuar.",
    chooseAtLeastOne: "Elige al menos una opción.",
    yes: "Sí",
    no: "No",
    hintText: "Pulsa Enter ↵",
    hintLong: "Pulsa ⌘ o Ctrl + Enter",
    hintChoice: "Pulsa A, B, C… o elige una opción",
    hintMulti: "Pulsa A, B, C… para marcar y luego Enter",
    hintYesNo: "Pulsa S para sí o N para no",
    hintRating: "Pulsa 1 a 5",
    hintScale: "Pulsa 0 a 9, o haz clic en 10",
    hintDate: "Pulsa Enter ↵",
    hintDropdown: "Elige una opción y luego Enter",
    hintStatement: "Pulsa Enter ↵",
    selectPlaceholder: "Elige una opción",
    thanksFallbackTitle: "Gracias",
    thanksFallbackMessage: "Tu respuesta quedó registrada.",
    saveFailed: "No pudimos guardar tu respuesta. Inténtalo de nuevo.",
    unavailable: "Este formulario no está disponible.",
    questionOf: "Pregunta {current} de {total}",
    untitled: "Formulario sin título",
    untitledQuestion: "Pregunta sin título",
    madeWith: "CPForm by IRS",
  },
  pt: {
    ok: "OK",
    continue: "Continuar",
    back: "Voltar",
    sending: "Enviando…",
    required: "Esta pergunta é obrigatória.",
    invalidEmail: "Digite um e-mail válido.",
    invalidPhone: "Digite um telefone válido.",
    invalidNumber: "Digite um número válido.",
    invalidDate: "Escolha uma data válida.",
    chooseOne: "Escolha uma opção para continuar.",
    chooseAtLeastOne: "Escolha pelo menos uma opção.",
    yes: "Sim",
    no: "Não",
    hintText: "Pressione Enter ↵",
    hintLong: "Pressione ⌘ ou Ctrl + Enter",
    hintChoice: "Pressione A, B, C… ou clique numa opção",
    hintMulti: "Pressione A, B, C… para marcar e depois Enter",
    hintYesNo: "Pressione S para sim ou N para não",
    hintRating: "Pressione 1 a 5",
    hintScale: "Pressione 0 a 9, ou clique em 10",
    hintDate: "Pressione Enter ↵",
    hintDropdown: "Escolha uma opção e depois Enter",
    hintStatement: "Pressione Enter ↵",
    selectPlaceholder: "Escolha uma opção",
    thanksFallbackTitle: "Obrigado",
    thanksFallbackMessage: "Sua resposta foi registrada.",
    saveFailed: "Não foi possível guardar a sua resposta. Tente novamente.",
    unavailable: "Este formulário não está disponível.",
    questionOf: "Pergunta {current} de {total}",
    untitled: "Formulário sem título",
    untitledQuestion: "Pergunta sem título",
    madeWith: "CPForm by IRS",
  },
} as const;

export type MessageKey = keyof (typeof messages)["en"];

export function translate(
  locale: Locale,
  key: MessageKey,
  vars?: Record<string, string | number>,
): string {
  const template = messages[locale][key] ?? messages.en[key];
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? ""));
}

export function yesNoKeys(locale: Locale): { yes: string; no: string } {
  return locale === "en" ? { yes: "y", no: "n" } : { yes: "s", no: "n" };
}

export function defaultThankYou(locale: Locale): { title: string; message: string } {
  return {
    title: translate(locale, "thanksFallbackTitle"),
    message: translate(locale, "thanksFallbackMessage"),
  };
}

export function welcomeCopy(locale: Locale): { title: string; description: string } {
  if (locale === "es") {
    return {
      title: "Bienvenida",
      description: "Las personas ven esta pantalla primero. Cámbiala por tu propia introducción.",
    };
  }
  if (locale === "pt") {
    return {
      title: "Boas-vindas",
      description: "As pessoas veem esta tela primeiro. Troque-a pela sua introdução.",
    };
  }
  return {
    title: "Welcome",
    description: "People see this screen first. Replace it with your own introduction.",
  };
}

export function untitledFormTitle(locale: Locale): string {
  return translate(locale, "untitled");
}
