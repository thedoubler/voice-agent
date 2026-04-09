"use client";
import React, { useState, useEffect } from "react";
import { 
  type ConsultationConfig, 
  type ConsultationType, 
  defaultConsultationConfig,
  getConsultationConfig,
  saveConsultationConfig 
} from '@/app/agentConfigs/consultationBooking';

interface ConsultationConfigProps {
  onClose: () => void;
}

export default function ConsultationConfig({ onClose }: ConsultationConfigProps) {
  const [config, setConfig] = useState<ConsultationConfig>(defaultConsultationConfig);
  const [newConsultationType, setNewConsultationType] = useState<Partial<ConsultationType>>({
    name: '',
    description: '',
    durationMinutes: 60,
    price: 500,
  });

  useEffect(() => {
    setConfig(getConsultationConfig());
  }, []);

  const handleSave = () => {
    saveConsultationConfig(config);
    alert('Configurația a fost salvată cu succes!');
    onClose();
  };

  const handleAddConsultationType = () => {
    if (!newConsultationType.name || !newConsultationType.description) {
      alert('Te rugăm să completezi numele și descrierea');
      return;
    }

    const newType: ConsultationType = {
      id: newConsultationType.name.toLowerCase().replace(/\s+/g, '-'),
      name: newConsultationType.name,
      description: newConsultationType.description,
      durationMinutes: newConsultationType.durationMinutes || 60,
      price: newConsultationType.price || 500,
    };

    setConfig({
      ...config,
      consultationTypes: [...config.consultationTypes, newType],
    });

    setNewConsultationType({
      name: '',
      description: '',
      durationMinutes: 60,
      price: 500,
    });
  };

  const handleRemoveConsultationType = (id: string) => {
    setConfig({
      ...config,
      consultationTypes: config.consultationTypes.filter(ct => ct.id !== id),
    });
  };

  const handleAddTimeSlot = () => {
    const time = prompt('Introduceți ora în format HH:MM (ex: 17:00):');
    if (time && /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/.test(time)) {
      if (!config.availableHours.includes(time)) {
        setConfig({
          ...config,
          availableHours: [...config.availableHours, time].sort(),
        });
      } else {
        alert('Această oră este deja adăugată');
      }
    } else if (time) {
      alert('Format invalid. Folosiți formatul HH:MM (ex: 17:00)');
    }
  };

  const handleRemoveTimeSlot = (time: string) => {
    setConfig({
      ...config,
      availableHours: config.availableHours.filter(t => t !== time),
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold">Configurare Consultanțe Drept Comercial</h2>
          <button
            onClick={onClose}
            className="text-gray-700 hover:text-gray-700 text-2xl"
          >
            ×
          </button>
        </div>

        <div className="space-y-6">
          {/* Ore disponibile */}
          <div>
            <h3 className="text-lg font-semibold mb-2">Ore Disponibile</h3>
            <div className="flex flex-wrap gap-2 mb-2">
              {config.availableHours.map(time => (
                <span
                  key={time}
                  className="bg-blue-100 text-blue-800 px-3 py-1 rounded-lg flex items-center gap-2"
                >
                  {time}
                  <button
                    onClick={() => handleRemoveTimeSlot(time)}
                    className="text-red-600 hover:text-red-800"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <button
              onClick={handleAddTimeSlot}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm"
            >
              + Adaugă Oră
            </button>
          </div>

          {/* Program de lucru */}
          <div>
            <h3 className="text-lg font-semibold mb-2">Program de Lucru</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Ora de început</label>
                <input
                  type="time"
                  value={config.workingHours.start}
                  onChange={(e) => setConfig({
                    ...config,
                    workingHours: { ...config.workingHours, start: e.target.value },
                  })}
                  className="w-full border rounded-lg px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Ora de sfârșit</label>
                <input
                  type="time"
                  value={config.workingHours.end}
                  onChange={(e) => setConfig({
                    ...config,
                    workingHours: { ...config.workingHours, end: e.target.value },
                  })}
                  className="w-full border rounded-lg px-3 py-2"
                />
              </div>
            </div>
            <div className="mt-2">
              <label className="block text-sm font-medium mb-1">Zile Lucrătoare</label>
              <div className="flex flex-wrap gap-2">
                {['Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă', 'Duminică'].map(day => (
                  <label key={day} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={config.workingDays.includes(day)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setConfig({
                            ...config,
                            workingDays: [...config.workingDays, day],
                          });
                        } else {
                          setConfig({
                            ...config,
                            workingDays: config.workingDays.filter(d => d !== day),
                          });
                        }
                      }}
                    />
                    {day}
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Tipuri de consultanță */}
          <div>
            <h3 className="text-lg font-semibold mb-2">Tipuri de Consultanță</h3>
            <div className="space-y-2 mb-4">
              {config.consultationTypes.map(type => (
                <div
                  key={type.id}
                  className="border rounded-lg p-3 flex justify-between items-start"
                >
                  <div className="flex-1">
                    <div className="font-medium">{type.name}</div>
                    <div className="text-sm text-gray-800">{type.description}</div>
                    <div className="text-sm text-gray-700 mt-1">
                      Durată: {type.durationMinutes} min | Preț: {type.price} {config.currency}
                    </div>
                  </div>
                  <button
                    onClick={() => handleRemoveConsultationType(type.id)}
                    className="text-red-600 hover:text-red-800 ml-2"
                  >
                    Șterge
                  </button>
                </div>
              ))}
            </div>

            {/* Formular pentru adăugare tip nou */}
            <div className="border-t pt-4">
              <h4 className="font-medium mb-2">Adaugă Tip Nou de Consultanță</h4>
              <div className="grid grid-cols-2 gap-4 mb-2">
                <div>
                  <label className="block text-sm font-medium mb-1">Nume *</label>
                  <input
                    type="text"
                    value={newConsultationType.name || ''}
                    onChange={(e) => setNewConsultationType({ ...newConsultationType, name: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2"
                    placeholder="ex: Consultanță Specializată"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Durată (minute)</label>
                  <input
                    type="number"
                    value={newConsultationType.durationMinutes || 60}
                    onChange={(e) => setNewConsultationType({ ...newConsultationType, durationMinutes: parseInt(e.target.value) || 60 })}
                    className="w-full border rounded-lg px-3 py-2"
                    min="15"
                    step="15"
                  />
                </div>
              </div>
              <div className="mb-2">
                <label className="block text-sm font-medium mb-1">Descriere *</label>
                <textarea
                  value={newConsultationType.description || ''}
                  onChange={(e) => setNewConsultationType({ ...newConsultationType, description: e.target.value })}
                  className="w-full border rounded-lg px-3 py-2"
                  rows={2}
                  placeholder="Descrierea tipului de consultanță"
                />
              </div>
              <div className="mb-2">
                <label className="block text-sm font-medium mb-1">Preț ({config.currency})</label>
                <input
                  type="number"
                  value={newConsultationType.price || 500}
                  onChange={(e) => setNewConsultationType({ ...newConsultationType, price: parseInt(e.target.value) || 500 })}
                  className="w-full border rounded-lg px-3 py-2"
                  min="0"
                />
              </div>
              <button
                onClick={handleAddConsultationType}
                className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
              >
                Adaugă Tip
              </button>
            </div>
          </div>

          {/* Preț și monedă */}
          <div>
            <h3 className="text-lg font-semibold mb-2">Setări Generale</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Preț Implicit ({config.currency})</label>
                <input
                  type="number"
                  value={config.pricePerConsultation}
                  onChange={(e) => setConfig({ ...config, pricePerConsultation: parseInt(e.target.value) || 500 })}
                  className="w-full border rounded-lg px-3 py-2"
                  min="0"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Monedă</label>
                <select
                  value={config.currency}
                  onChange={(e) => setConfig({ ...config, currency: e.target.value })}
                  className="w-full border rounded-lg px-3 py-2"
                >
                  <option value="RON">RON</option>
                  <option value="EUR">EUR</option>
                  <option value="USD">USD</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Butoane de acțiune */}
        <div className="flex justify-end gap-2 mt-6 pt-4 border-t">
          <button
            onClick={onClose}
            className="bg-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-400"
          >
            Anulează
          </button>
          <button
            onClick={handleSave}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            Salvează Configurația
          </button>
        </div>
      </div>
    </div>
  );
}

