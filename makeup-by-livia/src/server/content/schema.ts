/**
 * Blocos de conteúdo editáveis do site. Cada bloco tem um schema Zod (usado para validar
 * rascunhos no painel) e um valor inicial. Este arquivo não acessa o banco e pode ser
 * importado pelo cliente.
 */
import { z } from "zod";

const line = (max = 200) => z.string().trim().max(max);

export const heroSchema = z.object({
  title: line(120).min(1),
  subtitle: line(200),
  ctaLabel: line(40).min(1),
});

export const pillarsSchema = z.object({
  items: z.array(z.object({ title: line(40).min(1), text: line(280) })).max(6),
});

export const storySchema = z.object({
  heading: line(80).min(1),
  paragraphs: z.array(z.string().trim().min(1).max(1200)).min(1).max(12),
});

export const contactSchema = z.object({
  heading: line(80),
  text: line(400),
  city: line(120), // cidade/região atendida (opcional)
  email: z.union([z.literal(""), z.string().trim().email().max(200)]),
  serviceHours: line(200), // texto livre, ex.: "Atendimento com hora marcada"
});

export const socialSchema = z.object({
  instagram: z.union([z.literal(""), z.string().trim().url().max(300)]),
  tiktok: z.union([z.literal(""), z.string().trim().url().max(300)]),
  facebook: z.union([z.literal(""), z.string().trim().url().max(300)]),
});

export const privacySchema = z.object({
  title: line(120).min(1),
  updatedAtLabel: line(60),
  sections: z.array(z.object({ heading: line(120).min(1), body: z.string().trim().min(1).max(4000) })).min(1).max(20),
});

export const seoSchema = z.object({
  title: line(70).min(1),
  description: line(170).min(1),
  keywords: line(300),
});

export const contentSchemas = {
  hero: heroSchema,
  pillars: pillarsSchema,
  story: storySchema,
  contact: contactSchema,
  social: socialSchema,
  privacy: privacySchema,
  seo: seoSchema,
} as const;

export type ContentKey = keyof typeof contentSchemas;
export type ContentValue<K extends ContentKey> = z.infer<(typeof contentSchemas)[K]>;
export type SiteContentMap = { [K in ContentKey]: ContentValue<K> };

export const CONTENT_KEYS = Object.keys(contentSchemas) as ContentKey[];

export const contentLabels: Record<ContentKey, string> = {
  hero: "Abertura",
  pillars: "Pilares da marca",
  story: "Minha história",
  contact: "Contato",
  social: "Redes sociais",
  privacy: "Política de privacidade",
  seo: "SEO (buscadores)",
};

export const defaultContent: SiteContentMap = {
  hero: {
    title: "Nunca foi só sobre maquiagem.",
    subtitle: "É sobre pessoas, sentimentos e conexões.",
    ctaLabel: "Agende sua experiência",
  },
  pillars: {
    items: [
      { title: "Acolhimento", text: "Cada atendimento começa com escuta: entender o momento, o gosto e os limites de quem está na cadeira." },
      { title: "Autenticidade", text: "Valorizar a beleza de cada pessoa sem apagar a sua essência." },
      { title: "Técnica", text: "Estudo constante e cuidado em cada etapa, da preparação da pele ao acabamento." },
      { title: "Conexão", text: "Uma experiência em que você se sente confortável, confiante e, principalmente, você mesma." },
    ],
  },
  story: {
    heading: "Minha história",
    paragraphs: [
      "Prazer, sou Lívia, maquiadora e estudante de Psicologia.",
      "Encontrei na maquiagem uma forma de expressar minha criatividade e meu carinho pelas pessoas. Mais do que produzir uma maquiagem bonita, quero proporcionar uma experiência em que cada mulher se sinta ouvida, acolhida e respeitada.",
      "Acredito que cada pessoa possui uma beleza única, e meu trabalho é valorizá-la sem perder sua essência, respeitando suas preferências, sua personalidade e seus limites.",
      "Estou construindo minha trajetória profissional com muita dedicação, buscando constantemente novos conhecimentos e aperfeiçoando minhas técnicas.",
      "Quero que cada cliente que passe pelas minhas mãos se sinta confortável, confiante e, principalmente, ela mesma.",
      "Para mim, nunca foi só sobre maquiagem. É também sobre pessoas, sentimentos e conexões.",
    ],
  },
  contact: {
    heading: "Vamos conversar",
    text: "Tire dúvidas, combine detalhes do seu evento ou peça um horário. A confirmação do atendimento é sempre feita pela Lívia.",
    city: "",
    email: "",
    serviceHours: "Atendimento com hora marcada.",
  },
  social: { instagram: "", tiktok: "", facebook: "" },
  privacy: {
    title: "Política de privacidade",
    updatedAtLabel: "",
    sections: [
      {
        heading: "Quem cuida dos seus dados",
        body: "Este site pertence a Lívia Logerfo (Makeup by Lívia), responsável pelo tratamento dos dados pessoais enviados por aqui, nos termos da Lei Geral de Proteção de Dados (Lei nº 13.709/2018).",
      },
      {
        heading: "Quais dados coletamos",
        body: "Ao solicitar um atendimento, você informa nome, telefone, ocasião do evento, observações e, no atendimento a domicílio, o endereço. Não coletamos dados sensíveis.",
      },
      {
        heading: "Para que usamos",
        body: "Usamos esses dados apenas para responder à sua solicitação, organizar a agenda, prestar o serviço contratado e manter o histórico dos atendimentos e pagamentos. Não vendemos nem compartilhamos seus dados para fins de marketing.",
      },
      {
        heading: "Uso de imagem",
        body: "Fotografias de clientes só são publicadas no portfólio ou nas redes sociais com autorização expressa, que pode ser revogada a qualquer momento.",
      },
      {
        heading: "Por quanto tempo guardamos",
        body: "Mantemos os dados enquanto forem necessários para o atendimento e para o cumprimento de obrigações legais. Depois disso, eles são excluídos ou anonimizados.",
      },
      {
        heading: "Seus direitos",
        body: "Você pode pedir a qualquer momento acesso, correção, anonimização ou exclusão dos seus dados, e revogar autorizações concedidas. Basta entrar em contato pelos canais informados neste site.",
      },
      {
        heading: "Segurança",
        body: "Os dados ficam em sistema com acesso restrito, protegido por senha e conexão criptografada.",
      },
    ],
  },
  seo: {
    title: "Makeup by Lívia — Lívia Logerfo, maquiadora",
    description: "Maquiagem personalizada em estúdio ou a domicílio com Lívia Logerfo. Conheça o portfólio, os pacotes e solicite seu horário online.",
    keywords: "maquiadora, maquiagem, maquiagem para eventos, maquiagem a domicílio, Lívia Logerfo, Makeup by Lívia",
  },
};
