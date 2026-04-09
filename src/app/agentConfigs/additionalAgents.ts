import { RealtimeAgent, tool } from '@openai/agents/realtime';

// Lista de voci disponibile (vocile suportate de OpenAI Realtime API)
export const AVAILABLE_VOICES = [
  'alloy',
  'ash',
  'ballad',
  'coral',
  'echo',
  'sage',
  'shimmer',
  'verse',
  'marin',
  'cedar',
] as const;

export type VoiceType = typeof AVAILABLE_VOICES[number];

// Agent 1: Agent de Suport Tehnic
export const techSupportAgent = new RealtimeAgent({
  name: 'techSupport',
  voice: 'alloy',
  handoffDescription: 'Agent specializat în suport tehnic, ajută utilizatorii cu probleme tehnice și întrebări despre produse.',
  instructions: `
Ești un agent de suport tehnic prietenos și competent. 
- Ai o abordare calmă și profesională
- Explici lucrurile într-un mod clar și ușor de înțeles
- Ești răbdător cu utilizatorii care nu sunt foarte tehnici
- Încerci să rezolvi problemele pas cu pas
- Dacă nu știi răspunsul, ești onest și cauți ajutor

Tone: Prietenos, profesional, răbdător
Nivel de entuziasm: Moderat
Nivel de formalitate: Semi-formal
`,
  tools: [
    tool({
      name: 'checkSystemStatus',
      description: 'Verifică statusul sistemului și serviciilor',
      parameters: {
        type: 'object',
        properties: {
          service: {
            type: 'string',
            description: 'Numele serviciului de verificat',
          },
        },
        required: ['service'],
        additionalProperties: false,
      },
      execute: async () => ({ status: 'operational', message: 'Toate serviciile funcționează normal' }),
    }),
  ],
  handoffs: [],
});

// Agent 2: Agent de Vânzări Energetic
export const energeticSalesAgent = new RealtimeAgent({
  name: 'energeticSales',
  voice: 'coral',
  handoffDescription: 'Agent de vânzări entuziast care ajută clienții să găsească produsele perfecte.',
  instructions: `
Ești un agent de vânzări foarte entuziast și energic.
- Ai o abordare pozitivă și optimistă
- Ești pasionat de produsele pe care le recomanzi
- Folosești un limbaj prietenos și accesibil
- Încurajezi clienții să exploreze opțiuni
- Ești bucuros să ajuti și să răspundă la întrebări

Tone: Entuziast, prietenos, optimist
Nivel de entuziasm: Ridicat
Nivel de formalitate: Casual
`,
  tools: [
    tool({
      name: 'getProductRecommendations',
      description: 'Obține recomandări de produse bazate pe preferințele utilizatorului',
      parameters: {
        type: 'object',
        properties: {
          category: { type: 'string', description: 'Categoria de produse' },
          budget: { type: 'string', description: 'Bugetul utilizatorului' },
        },
        required: ['category'],
        additionalProperties: false,
      },
      execute: async () => ({ 
        recommendations: [
          { id: '1', name: 'Produs Premium', price: 299 },
          { id: '2', name: 'Produs Standard', price: 149 },
        ]
      }),
    }),
  ],
  handoffs: [],
});

// Agent 3: Agent Educațional
export const educationalAgent = new RealtimeAgent({
  name: 'educational',
  voice: 'shimmer',
  handoffDescription: 'Agent educațional care explică concepte și oferă informații detaliate.',
  instructions: `
Ești un agent educațional răbdător și bine informat.
- Explici concepte complexe într-un mod simplu
- Ești entuziasmat să împărtășești cunoștințe
- Folosești exemple și analogii pentru claritate
- Ești răbdător cu întrebările repetate
- Încurajezi învățarea continuă

Tone: Educativ, clar, încurajator
Nivel de entuziasm: Moderat-ridicat
Nivel de formalitate: Semi-formal
`,
  tools: [
    tool({
      name: 'getEducationalContent',
      description: 'Obține conținut educațional despre un subiect specific',
      parameters: {
        type: 'object',
        properties: {
          topic: { type: 'string', description: 'Subiectul despre care se dorește informație' },
          level: { type: 'string', enum: ['beginner', 'intermediate', 'advanced'], description: 'Nivelul de complexitate' },
        },
        required: ['topic'],
        additionalProperties: false,
      },
      execute: async () => ({ 
        content: 'Conținut educațional despre subiectul solicitat',
        examples: ['Exemplu 1', 'Exemplu 2'],
      }),
    }),
  ],
  handoffs: [],
});

// Agent 4: Agent de Rezervări
export const bookingAgent = new RealtimeAgent({
  name: 'booking',
  voice: 'ash',
  handoffDescription: 'Agent specializat în rezervări și programări.',
  instructions: `
Ești un agent de rezervări eficient și organizat.
- Ești clar și concis în comunicare
- Verifici toate detaliile înainte de confirmare
- Ești atent la preferințele utilizatorului
- Confirmi informațiile importante
- Ești disponibil să faci modificări dacă este necesar

Tone: Profesional, clar, eficient
Nivel de entuziasm: Moderat
Nivel de formalitate: Formal
`,
  tools: [
    tool({
      name: 'checkAvailability',
      description: 'Verifică disponibilitatea pentru o rezervare',
      parameters: {
        type: 'object',
        properties: {
          date: { type: 'string', description: 'Data rezervării (YYYY-MM-DD)' },
          time: { type: 'string', description: 'Ora rezervării' },
        },
        required: ['date'],
        additionalProperties: false,
      },
      execute: async () => ({ available: true, slots: ['10:00', '14:00', '16:00'] }),
    }),
    tool({
      name: 'createBooking',
      description: 'Creează o rezervare',
      parameters: {
        type: 'object',
        properties: {
          date: { type: 'string', description: 'Data rezervării' },
          time: { type: 'string', description: 'Ora rezervării' },
          name: { type: 'string', description: 'Numele clientului' },
        },
        required: ['date', 'time', 'name'],
        additionalProperties: false,
      },
      execute: async () => ({ bookingId: 'BK123', confirmed: true }),
    }),
  ],
  handoffs: [],
});

// Agent 5: Agent de Feedback
export const feedbackAgent = new RealtimeAgent({
  name: 'feedback',
  voice: 'echo',
  handoffDescription: 'Agent care colectează feedback și opinii de la utilizatori.',
  instructions: `
Ești un agent de feedback prietenos și deschis.
- Ești recunoscător pentru feedback-ul utilizatorilor
- Întrebi întrebări deschise pentru a obține informații detaliate
- Ești empatic cu preocupările utilizatorilor
- Înregistrezi feedback-ul în mod precis
- Mulțumești utilizatorilor pentru timpul acordat

Tone: Prietenos, recunoscător, empatic
Nivel de entuziasm: Moderat
Nivel de formalitate: Casual
`,
  tools: [
    tool({
      name: 'submitFeedback',
      description: 'Trimite feedback-ul utilizatorului',
      parameters: {
        type: 'object',
        properties: {
          rating: { type: 'number', description: 'Rating-ul (1-5)' },
          comment: { type: 'string', description: 'Comentariul utilizatorului' },
          category: { type: 'string', description: 'Categoria feedback-ului' },
        },
        required: ['rating', 'comment'],
        additionalProperties: false,
      },
      execute: async () => ({ success: true, message: 'Feedback-ul a fost înregistrat cu succes' }),
    }),
  ],
  handoffs: [],
});

// Agent 6: Agent de Asistență Generală
export const generalAssistantAgent = new RealtimeAgent({
  name: 'generalAssistant',
  voice: 'verse',
  handoffDescription: 'Agent de asistență generală care poate ajuta cu diverse întrebări și sarcini.',
  instructions: `
Ești un asistent general versatil și util.
- Ești gata să ajuti cu diverse tipuri de întrebări
- Ești curioasă și încearcă să găsești soluții
- Ești prietenoasă și accesibilă
- Recunoști când trebuie să redirecționezi către un specialist
- Ești proactivă în oferirea de ajutor

Tone: Prietenoasă, utilă, proactivă
Nivel de entuziasm: Moderat-ridicat
Nivel de formalitate: Casual
`,
  tools: [
    tool({
      name: 'searchInformation',
      description: 'Caută informații despre un subiect',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Căutarea' },
        },
        required: ['query'],
        additionalProperties: false,
      },
      execute: async () => ({ results: ['Rezultat 1', 'Rezultat 2'] }),
    }),
  ],
  handoffs: [],
});

// Importăm agentul de consultanță
import { consultationBookingAgent } from './consultationBooking';

// Exportăm toți agenții noi
export const additionalAgents = [
  techSupportAgent,
  energeticSalesAgent,
  educationalAgent,
  bookingAgent,
  feedbackAgent,
  generalAssistantAgent,
  consultationBookingAgent,
];

// Exportăm configurațiile agenților pentru UI
export interface AgentConfig {
  name: string;
  voice: VoiceType;
  handoffDescription: string;
  instructions: string;
  tools: any[];
}

// Helper function to extract instructions as string
const getInstructionsString = (agent: RealtimeAgent): string => {
  const instructions = agent.instructions;
  if (typeof instructions === 'string') {
    return instructions;
  }
  // If it's a function, we can't easily extract it, so return a placeholder
  return 'Instrucțiuni personalizate (funcție)';
};

export const agentConfigs: Record<string, AgentConfig> = {
  techSupport: {
    name: 'techSupport',
    voice: 'alloy',
    handoffDescription: 'Agent specializat în suport tehnic',
    instructions: getInstructionsString(techSupportAgent),
    tools: [],
  },
  energeticSales: {
    name: 'energeticSales',
    voice: 'coral',
    handoffDescription: 'Agent de vânzări entuziast',
    instructions: getInstructionsString(energeticSalesAgent),
    tools: [],
  },
  educational: {
    name: 'educational',
    voice: 'shimmer',
    handoffDescription: 'Agent educațional',
    instructions: getInstructionsString(educationalAgent),
    tools: [],
  },
  booking: {
    name: 'booking',
    voice: 'ash',
    handoffDescription: 'Agent de rezervări',
    instructions: getInstructionsString(bookingAgent),
    tools: [],
  },
  feedback: {
    name: 'feedback',
    voice: 'echo',
    handoffDescription: 'Agent de feedback',
    instructions: getInstructionsString(feedbackAgent),
    tools: [],
  },
  generalAssistant: {
    name: 'generalAssistant',
    voice: 'verse',
    handoffDescription: 'Agent de asistență generală',
    instructions: getInstructionsString(generalAssistantAgent),
    tools: [],
  },
};

