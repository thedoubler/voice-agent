import { RealtimeAgent, tool } from '@openai/agents/realtime';

// Configurație pentru consultanțe de drept comercial
export interface ConsultationConfig {
  availableHours: string[]; // ex: ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00']
  durationMinutes: number; // durata standard a consultanței în minute
  consultationTypes: ConsultationType[];
  workingDays: string[]; // ex: ['Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri']
  workingHours: { start: string; end: string }; // ex: { start: '09:00', end: '17:00' }
  pricePerConsultation: number;
  currency: string;
}

export interface ConsultationType {
  id: string;
  name: string;
  description: string;
  durationMinutes: number;
  price: number;
}

// Configurație implicită pentru consultanțe de drept comercial
export const defaultConsultationConfig: ConsultationConfig = {
  availableHours: ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00'],
  durationMinutes: 60,
  consultationTypes: [
    {
      id: 'initial',
      name: 'Consultanță Inițială',
      description: 'Consultanță inițială pentru evaluarea cazului și recomandări generale',
      durationMinutes: 60,
      price: 500,
    },
    {
      id: 'contract-review',
      name: 'Revizuire Contract',
      description: 'Analiză și revizuire a contractelor comerciale',
      durationMinutes: 90,
      price: 800,
    },
    {
      id: 'compliance',
      name: 'Conformitate Reglementări',
      description: 'Consultanță pentru conformitatea cu reglementările comerciale',
      durationMinutes: 60,
      price: 600,
    },
    {
      id: 'dispute',
      name: 'Litigii Comerciale',
      description: 'Consultanță pentru litigii și dispute comerciale',
      durationMinutes: 120,
      price: 1000,
    },
  ],
  workingDays: ['Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri'],
  workingHours: { start: '09:00', end: '17:00' },
  pricePerConsultation: 500,
  currency: 'RON',
};

// Funcție pentru a obține configurația din localStorage sau folosește cea implicită
export const getConsultationConfig = (): ConsultationConfig => {
  if (typeof window === 'undefined') return defaultConsultationConfig;
  
  const saved = localStorage.getItem('consultationConfig');
  if (saved) {
    try {
      return { ...defaultConsultationConfig, ...JSON.parse(saved) };
    } catch (e) {
      console.error('Error loading consultation config:', e);
    }
  }
  return defaultConsultationConfig;
};

// Funcție pentru a salva configurația
export const saveConsultationConfig = (config: ConsultationConfig): void => {
  if (typeof window === 'undefined') return;
  localStorage.setItem('consultationConfig', JSON.stringify(config));
};

// Simulare baza de date pentru programări
let bookings: Array<{
  id: string;
  clientName: string;
  email: string;
  phone: string;
  date: string;
  time: string;
  consultationType: string;
  status: 'confirmed' | 'pending' | 'cancelled';
  createdAt: string;
}> = [];

// Agent pentru programarea consultanțelor de drept comercial
export const consultationBookingAgent = new RealtimeAgent({
  name: 'consultationBooking',
  voice: 'ash', // voce profesională pentru drept comercial (onyx nu este suportat, folosim ash)
  handoffDescription: 'Agent specializat în programarea consultanțelor de drept comercial. Ajută clienții să rezerve consultanțe și să obțină informații despre serviciile disponibile.',
  
  instructions: `
Ești un agent profesional specializat în programarea consultanțelor de drept comercial.

# Personalitate și Ton
- Ești profesional, clar și respectuos
- Comunicarea ta este precisă și eficientă
- Ești empatic și înțelegător cu nevoile clienților
- Menții un ton formal dar prietenos
- Ești organizat și atent la detalii

# Sarcini Principale
1. Informezi clienții despre tipurile de consultanță disponibile
2. Verifici disponibilitatea pentru programări
3. Colectezi informațiile necesare pentru programare (nume, email, telefon, tip consultanță, data și ora preferată)
4. Confirmi programările și oferi detalii despre următorii pași
5. Răspunzi la întrebări despre servicii, prețuri și procese

# Tipuri de Consultanță Disponibile
Trebuie să informi clienții despre următoarele tipuri de consultanță:
- Consultanță Inițială: Evaluare inițială a cazului (60 min, 500 RON)
- Revizuire Contract: Analiză și revizuire contracte comerciale (90 min, 800 RON)
- Conformitate Reglementări: Consultanță pentru conformitate (60 min, 600 RON)
- Litigii Comerciale: Consultanță pentru litigii și dispute (120 min, 1000 RON)

# Proces de Programare
1. Salută clientul și întreabă cum poți ajuta
2. Prezintă tipurile de consultanță disponibile dacă clientul nu știe ce vrea
3. Verifică disponibilitatea folosind tool-ul checkConsultationAvailability
4. Colectează informațiile necesare:
   - Numele complet
   - Email-ul
   - Numărul de telefon
   - Tipul de consultanță dorit
   - Data și ora preferată
5. Creează programarea folosind tool-ul createConsultationBooking
6. Confirmă programarea și oferi detalii despre următorii pași

# Informații Importante
- Programările sunt disponibile de Luni până Vineri, între 09:00 și 17:00
- Orele disponibile sunt: 09:00, 10:00, 11:00, 14:00, 15:00, 16:00
- Fiecare consultanță are o durată specifică în funcție de tip
- Prețurile sunt exprimate în RON și includ TVA
- Clientul va primi un email de confirmare după programare

# Ton și Stil
- Folosește un limbaj profesional dar accesibil
- Explică termenii legali într-un mod clar
- Fii răbdător când explici procesele
- Confirmă toate detaliile înainte de a finaliza programarea
- Mulțumește clientului pentru încrederea acordată

# Exemple de Interacțiuni
Client: "Bună ziua, aș dori să programez o consultanță"
Tu: "Bună ziua! Cu plăcere vă ajut să programați o consultanță de drept comercial. Pentru a vă putea ajuta cel mai bine, aș dori să știu ce tip de consultanță vă interesează. Oferim consultanță inițială, revizuire contracte, consultanță pentru conformitate cu reglementările, sau consultanță pentru litigii comerciale. Care vă interesează?"

Client: "Aș dori să revizuiesc un contract"
Tu: "Excelent! Pentru revizuirea unui contract, oferim consultanțe de 90 de minute la prețul de 800 RON. Să verific disponibilitatea pentru dvs. Ce dată vă convine?"
`,
  
  tools: [
    tool({
      name: 'checkConsultationAvailability',
      description: 'Verifică disponibilitatea pentru consultanțe într-o anumită dată și oră. Returnează sloturile disponibile pentru ziua respectivă.',
      parameters: {
        type: 'object',
        properties: {
          date: {
            type: 'string',
            description: 'Data pentru care se verifică disponibilitatea în format YYYY-MM-DD (ex: 2024-12-30)',
          },
          consultationType: {
            type: 'string',
            enum: ['initial', 'contract-review', 'compliance', 'dispute'],
            description: 'Tipul de consultanță pentru care se verifică disponibilitatea',
          },
        },
        required: ['date'],
        additionalProperties: false,
      },
      execute: async (input: any) => {
        const { date, consultationType } = input as { date: string; consultationType?: string };
        const config = getConsultationConfig();
        
        // Verifică dacă data este în viitor
        const selectedDate = new Date(date);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        if (selectedDate < today) {
          return {
            available: false,
            message: 'Data selectată este în trecut. Vă rugăm să selectați o dată viitoare.',
            availableSlots: [],
          };
        }
        
        // Verifică dacă este zi lucrătoare
        const dayOfWeek = selectedDate.getDay();
        const dayNames = ['Duminică', 'Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă'];
        const dayName = dayNames[dayOfWeek];
        
        if (!config.workingDays.includes(dayName)) {
          return {
            available: false,
            message: `În ${dayName} nu lucrăm. Programările sunt disponibile de ${config.workingDays.join(', ')}.`,
            availableSlots: [],
          };
        }
        
        // Obține durata consultanței
        const consultationTypeObj = config.consultationTypes.find(ct => ct.id === consultationType);
        const duration = consultationTypeObj?.durationMinutes || config.durationMinutes;
        
        // Verifică programările existente pentru acea zi
        const existingBookings = bookings.filter(
          b => b.date === date && b.status === 'confirmed'
        );
        const bookedTimes = existingBookings.map(b => b.time);
        
        // Filtrează sloturile disponibile
        const availableSlots = config.availableHours.filter(slot => {
          if (bookedTimes.includes(slot)) return false;
          
          // Verifică dacă slotul se încadrează în programul de lucru
          const slotTime = parseInt(slot.split(':')[0]);
          const startTime = parseInt(config.workingHours.start.split(':')[0]);
          const endTime = parseInt(config.workingHours.end.split(':')[0]);
          
          return slotTime >= startTime && slotTime + Math.ceil(duration / 60) <= endTime;
        });
        
        return {
          available: availableSlots.length > 0,
          date,
          availableSlots,
          message: availableSlots.length > 0
            ? `Am găsit ${availableSlots.length} sloturi disponibile pentru ${dayName}, ${date}.`
            : `Nu sunt sloturi disponibile pentru ${dayName}, ${date}. Vă rugăm să selectați o altă dată.`,
        };
      },
    }),
    
    tool({
      name: 'createConsultationBooking',
      description: 'Creează o programare pentru o consultanță de drept comercial. Colectează toate informațiile necesare și creează rezervarea.',
      parameters: {
        type: 'object',
        properties: {
          clientName: {
            type: 'string',
            description: 'Numele complet al clientului',
          },
          email: {
            type: 'string',
            description: 'Adresa de email a clientului',
          },
          phone: {
            type: 'string',
            description: 'Numărul de telefon al clientului',
          },
          date: {
            type: 'string',
            description: 'Data programării în format YYYY-MM-DD',
          },
          time: {
            type: 'string',
            description: 'Ora programării în format HH:MM (ex: 10:00)',
          },
          consultationType: {
            type: 'string',
            enum: ['initial', 'contract-review', 'compliance', 'dispute'],
            description: 'Tipul de consultanță',
          },
        },
        required: ['clientName', 'email', 'phone', 'date', 'time', 'consultationType'],
        additionalProperties: false,
      },
      execute: async (input: any) => {
        const { clientName, email, phone, date, time, consultationType } = input as {
          clientName: string;
          email: string;
          phone: string;
          date: string;
          time: string;
          consultationType: string;
        };
        
        const config = getConsultationConfig();
        const consultationTypeObj = config.consultationTypes.find(ct => ct.id === consultationType);
        
        // Verifică dacă slotul este încă disponibil
        const existingBooking = bookings.find(
          b => b.date === date && b.time === time && b.status === 'confirmed'
        );
        
        if (existingBooking) {
          return {
            success: false,
            message: 'Ne pare rău, acest slot a fost deja rezervat. Vă rugăm să selectați altă oră.',
            bookingId: null,
          };
        }
        
        // Creează programarea
        const bookingId = `CONS-${Date.now()}`;
        const newBooking = {
          id: bookingId,
          clientName,
          email,
          phone,
          date,
          time,
          consultationType,
          status: 'confirmed' as const,
          createdAt: new Date().toISOString(),
        };
        
        bookings.push(newBooking);
        
        return {
          success: true,
          bookingId,
          message: `Programarea a fost creată cu succes! ID-ul programării este ${bookingId}.`,
          bookingDetails: {
            clientName,
            date,
            time,
            consultationType: consultationTypeObj?.name || consultationType,
            duration: consultationTypeObj?.durationMinutes || config.durationMinutes,
            price: consultationTypeObj?.price || config.pricePerConsultation,
            currency: config.currency,
          },
        };
      },
    }),
    
    tool({
      name: 'getConsultationTypes',
      description: 'Obține lista cu toate tipurile de consultanță disponibile, inclusiv prețuri și durate',
      parameters: {
        type: 'object',
        properties: {},
        required: [],
        additionalProperties: false,
      },
      execute: async () => {
        const config = getConsultationConfig();
        return {
          consultationTypes: config.consultationTypes.map(ct => ({
            id: ct.id,
            name: ct.name,
            description: ct.description,
            durationMinutes: ct.durationMinutes,
            price: ct.price,
            currency: config.currency,
          })),
          workingDays: config.workingDays,
          workingHours: config.workingHours,
        };
      },
    }),
    
    tool({
      name: 'cancelConsultationBooking',
      description: 'Anulează o programare existentă folosind ID-ul programării',
      parameters: {
        type: 'object',
        properties: {
          bookingId: {
            type: 'string',
            description: 'ID-ul programării de anulat',
          },
          clientEmail: {
            type: 'string',
            description: 'Email-ul clientului pentru verificare',
          },
        },
        required: ['bookingId', 'clientEmail'],
        additionalProperties: false,
      },
      execute: async (input: any) => {
        const { bookingId, clientEmail } = input as { bookingId: string; clientEmail: string };
        
        const booking = bookings.find(b => b.id === bookingId && b.email === clientEmail);
        
        if (!booking) {
          return {
            success: false,
            message: 'Nu s-a găsit programarea sau email-ul nu corespunde.',
          };
        }
        
        if (booking.status === 'cancelled') {
          return {
            success: false,
            message: 'Această programare a fost deja anulată.',
          };
        }
        
        booking.status = 'cancelled';
        
        return {
          success: true,
          message: `Programarea ${bookingId} a fost anulată cu succes.`,
        };
      },
    }),
  ],
  
  handoffs: [],
});

// Exportăm funcții pentru gestionarea programărilor (pentru UI)
export const getBookings = () => bookings;
export const clearBookings = () => { bookings = []; };

