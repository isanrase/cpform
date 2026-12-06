import { PrismaClient, type Prisma } from "@prisma/client";

const prisma = new PrismaClient();

function daysAgo(days: number, hours = 10): Date {
  return new Date(Date.now() - (days * 24 + hours) * 60 * 60 * 1000);
}

function answer(questionId: string, value: string | string[]): Prisma.AnswerCreateWithoutResponseInput {
  return { questionId, valueJson: JSON.stringify(value) };
}

async function main() {
  await prisma.form.deleteMany({
    where: { slug: { in: ["certification-interest", "satisfaccion-del-evento"] } },
  });

  await prisma.form.create({
    data: {
      id: "form_certification_interest",
      slug: "certification-interest",
      title: "Certification interest",
      description: "Tell us what you want to learn next.",
      published: true,
      locale: "en",
      primaryColor: "#146c43",
      backgroundColor: "#f4efe6",
      textColor: "#1b2430",
      font: "fraunces",
      thankYouTitle: "You're on the list",
      thankYouMessage: "Thanks for sharing what you want to learn. We'll use these answers to suggest a path.",
      thankYouButtonLabel: "Back to CPForm",
      thankYouRedirectUrl: "/",
      questions: {
        create: [
          q("q_welcome", 0, "statement", "Find your next certification", "A few questions about what you want to learn. It takes about two minutes.", false),
          q("q_name", 1, "short_text", "What's your name?", "", true),
          q("q_email", 2, "email", "What's your email?", "We'll send a study outline here. No newsletter.", true),
          q("q_area", 3, "multiple_choice", "Which area interests you most?", "", true, [
            ["opt_cloud", "Cloud"],
            ["opt_data", "Data"],
            ["opt_security", "Cybersecurity"],
            ["opt_agile", "Agile delivery"],
            ["opt_unsure", "I'm not sure yet"],
          ]),
          q("q_years", 4, "dropdown", "How long have you worked in the field?", "", true, [
            ["opt_new", "Just starting"],
            ["opt_1_3", "1–3 years"],
            ["opt_4_7", "4–7 years"],
            ["opt_8", "8 or more"],
          ]),
          q("q_date", 5, "date", "When would you like to sit an exam?", "Leave this blank if you don't have a date in mind.", false),
          q("q_confidence", 6, "opinion_scale", "How confident are you about taking an exam in the next 90 days?", "0 is not at all. 10 is completely sure.", true),
          q("q_topics", 7, "checkboxes", "Which topics should a study plan cover?", "", true, [
            ["opt_labs", "Hands-on labs"],
            ["opt_exams", "Practice exams"],
            ["opt_live", "Live sessions"],
            ["opt_reading", "Self-paced reading"],
          ]),
          q("q_rating", 8, "rating", "How would you rate your last certification experience?", "Skip this if it would be your first.", false),
          q(
            "q_contact",
            9,
            "yes_no",
            "Would you like someone to contact you?",
            "",
            true,
            [],
            [{ id: "rule_contact_no", equals: "no", targetId: "q_notes" }],
          ),
          q("q_phone", 10, "phone", "What's the best phone number?", "Only if you'd like a call.", false),
          q("q_notes", 11, "long_text", "Anything else we should know?", "", false),
        ],
      },
      responses: {
        create: [
          response(daysAgo(1), [
            answer("q_name", "Maya Chen"),
            answer("q_email", "maya@example.com"),
            answer("q_area", "opt_cloud"),
            answer("q_years", "opt_4_7"),
            answer("q_date", "2026-03-12"),
            answer("q_confidence", "8"),
            answer("q_topics", ["opt_labs", "opt_exams"]),
            answer("q_rating", "4"),
            answer("q_contact", "yes"),
            answer("q_phone", "+1 415 555 0134"),
            answer("q_notes", "Prefer evening sessions."),
          ]),
          response(daysAgo(2), [
            answer("q_name", "Luis Ortega"),
            answer("q_email", "luis@example.com"),
            answer("q_area", "opt_data"),
            answer("q_years", "opt_1_3"),
            answer("q_confidence", "6"),
            answer("q_topics", ["opt_exams"]),
            answer("q_contact", "no"),
          ]),
          response(daysAgo(3, 4), [
            answer("q_name", "Amira Haddad"),
            answer("q_email", "amira@example.com"),
            answer("q_area", "opt_security"),
            answer("q_years", "opt_8"),
            answer("q_date", "2026-06-02"),
            answer("q_confidence", "9"),
            answer("q_topics", ["opt_labs", "opt_live"]),
            answer("q_rating", "5"),
            answer("q_contact", "yes"),
            answer("q_phone", "+44 7700 900123"),
            answer("q_notes", "Need a weekend cohort."),
          ]),
          response(daysAgo(4), [
            answer("q_name", "Jonah Blake"),
            answer("q_email", "jonah@example.com"),
            answer("q_area", "opt_agile"),
            answer("q_years", "opt_new"),
            answer("q_confidence", "3"),
            answer("q_topics", ["opt_reading"]),
            answer("q_contact", "no"),
            answer("q_notes", "First time looking at a certification."),
          ]),
          response(daysAgo(6, 2), [
            answer("q_name", "Priya Nair"),
            answer("q_email", "priya@example.com"),
            answer("q_area", "opt_unsure"),
            answer("q_years", "opt_1_3"),
            answer("q_confidence", "5"),
            answer("q_topics", ["opt_labs", "opt_reading", "opt_exams"]),
            answer("q_rating", "3"),
            answer("q_contact", "yes"),
          ]),
          response(daysAgo(8), [
            answer("q_name", "Elena Vos"),
            answer("q_email", "elena@example.com"),
            answer("q_area", "opt_cloud"),
            answer("q_years", "opt_4_7"),
            answer("q_confidence", "7"),
            answer("q_topics", ["opt_live"]),
            answer("q_rating", "4"),
            answer("q_contact", "no"),
          ]),
          response(daysAgo(11, 6), [
            answer("q_name", "Samir Adel"),
            answer("q_email", "samir@example.com"),
            answer("q_area", "opt_data"),
            answer("q_years", "opt_8"),
            answer("q_confidence", "10"),
            answer("q_topics", ["opt_exams", "opt_labs"]),
            answer("q_rating", "5"),
            answer("q_contact", "yes"),
            answer("q_phone", "+1 202 555 0177"),
          ]),
          response(daysAgo(14), [
            answer("q_name", "Inés Duarte"),
            answer("q_email", "ines@example.com"),
            answer("q_area", "opt_security"),
            answer("q_years", "opt_new"),
            answer("q_confidence", "2"),
            answer("q_topics", ["opt_reading", "opt_live"]),
            answer("q_contact", "no"),
            answer("q_notes", "Quiero materiales en español."),
          ]),
        ],
      },
    },
  });

  await prisma.form.create({
    data: {
      id: "form_event_satisfaction",
      slug: "satisfaccion-del-evento",
      title: "Satisfacción del evento",
      description: "Cuéntanos cómo estuvo.",
      published: true,
      locale: "es",
      primaryColor: "#1d4e89",
      backgroundColor: "#f7f3ec",
      textColor: "#1b2430",
      font: "newsreader",
      thankYouTitle: "Gracias",
      thankYouMessage: "Tu opinión ya quedó guardada.",
      questions: {
        create: [
          q("q_es_welcome", 0, "statement", "Gracias por venir", "Son cuatro preguntas. No hay respuestas incorrectas.", false),
          q("q_es_name", 1, "short_text", "¿Cómo te llamas?", "", true),
          q("q_es_rating", 2, "rating", "¿Cómo calificarías el evento?", "", true),
          q("q_es_return", 3, "yes_no", "¿Volverías a un evento como este?", "", true),
          q("q_es_comment", 4, "long_text", "¿Qué deberíamos repetir o cambiar?", "", false),
        ],
      },
      responses: {
        create: [
          response(daysAgo(1, 3), [
            answer("q_es_name", "Carmen"),
            answer("q_es_rating", "5"),
            answer("q_es_return", "yes"),
            answer("q_es_comment", "Los talleres prácticos."),
          ]),
          response(daysAgo(2, 5), [
            answer("q_es_name", "Hugo"),
            answer("q_es_rating", "4"),
            answer("q_es_return", "yes"),
          ]),
          response(daysAgo(5), [
            answer("q_es_name", "Lía"),
            answer("q_es_rating", "3"),
            answer("q_es_return", "no"),
            answer("q_es_comment", "El horario fue largo."),
          ]),
        ],
      },
    },
  });
}

function q(
  id: string,
  position: number,
  type: string,
  title: string,
  description: string,
  required: boolean,
  options: [string, string][] = [],
  logic: { id: string; equals: string; targetId: string }[] = [],
): Prisma.QuestionCreateWithoutFormInput {
  return {
    id,
    position,
    type,
    title,
    description,
    required,
    optionsJson: JSON.stringify(options.map(([optionId, label]) => ({ id: optionId, label }))),
    logicJson: JSON.stringify(logic),
  };
}

function response(
  submittedAt: Date,
  answers: Prisma.AnswerCreateWithoutResponseInput[],
): Prisma.ResponseCreateWithoutFormInput {
  return { submittedAt, answers: { create: answers } };
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error: unknown) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
