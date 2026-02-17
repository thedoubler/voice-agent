"use client";

import React, { useState, useEffect } from 'react';

export default function MakeCall() {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [twilioPhoneNumber, setTwilioPhoneNumber] = useState<string>('');
  const [isCalling, setIsCalling] = useState(false);
  const [callStatus, setCallStatus] = useState<{
    success: boolean;
    message: string;
    callSid?: string;
  } | null>(null);

  // Fetch Twilio phone number from API
  useEffect(() => {
    fetch('/api/twilio/phone-number')
      .then(res => res.json())
      .then(data => {
        if (data.phoneNumber) {
          setTwilioPhoneNumber(data.phoneNumber);
        }
      })
      .catch(err => console.error('Error fetching phone number:', err));
  }, []);

  const handleMakeCall = async () => {
    if (!phoneNumber.trim()) {
      setCallStatus({
        success: false,
        message: 'Te rugăm să introduci un număr de telefon',
      });
      return;
    }

    if (!twilioPhoneNumber) {
      setCallStatus({
        success: false,
        message: 'Numărul Twilio nu este configurat',
      });
      return;
    }

    setIsCalling(true);
    setCallStatus(null);

    try {
      const response = await fetch('/api/twilio/make-call', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          to: phoneNumber.trim(),
          from: twilioPhoneNumber,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setCallStatus({
          success: true,
          message: `Call initiated! Status: ${data.status}`,
          callSid: data.callSid,
        });
        setPhoneNumber(''); // Clear input on success
      } else {
        let errorMessage = data.message || data.error || 'Failed to make call';
        
        // Add more details if available
        if (data.code) {
          errorMessage += ` (Code: ${data.code})`;
        }
        
        // Common error messages
        if (errorMessage.includes('credentials') || data.code === 'MISSING_CREDENTIALS') {
          errorMessage = 'Twilio credentials not configured. Please check your .env file and add TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN.';
        } else if (data.code === 20003 || errorMessage.includes('20003')) {
          errorMessage = 'Twilio authentication failed. Please check your TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN in .env file. Make sure they are correct.';
        } else if (errorMessage.includes('phone number')) {
          errorMessage = 'Invalid phone number format. Use format: +[country code][number]';
        } else if (data.code === 'INVALID_ACCOUNT_SID' || data.code === 'INVALID_AUTH_TOKEN') {
          errorMessage = data.message || errorMessage;
        }
        
        setCallStatus({
          success: false,
          message: errorMessage,
        });
      }
    } catch (error: any) {
      setCallStatus({
        success: false,
        message: error.message || 'Network error',
      });
    } finally {
      setIsCalling(false);
    }
  };

  return (
    <div className="bg-white p-4 rounded-lg shadow-md border border-gray-200">
      <h3 className="text-lg font-semibold mb-3 text-gray-800">
        📞 Make Outbound Call
      </h3>
      
      <div className="space-y-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Număr de telefon
          </label>
          <input
            type="tel"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            placeholder="+40766356935"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-base"
            disabled={isCalling}
          />
          <p className="text-xs text-gray-500 mt-1">
            Format: +[cod țară][număr] (ex: +40766356935)
          </p>
          {twilioPhoneNumber && (
            <p className="text-xs text-gray-600 mt-1">
              Apel din: {twilioPhoneNumber}
            </p>
          )}
        </div>

        <button
          onClick={handleMakeCall}
          disabled={isCalling || !phoneNumber.trim() || !twilioPhoneNumber}
          className="w-full bg-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
        >
          {isCalling ? 'Se apelează...' : 'Apelează'}
        </button>

        {callStatus && (
          <div
            className={`p-3 rounded-lg text-sm ${
              callStatus.success
                ? 'bg-green-50 text-green-800 border border-green-200'
                : 'bg-red-50 text-red-800 border border-red-200'
            }`}
          >
            <div className="font-medium">
              {callStatus.success ? '✓ Succes' : '✗ Eroare'}
            </div>
            <div className="mt-1">{callStatus.message}</div>
            {callStatus.callSid && (
              <div className="mt-1 text-xs opacity-75">
                Call SID: {callStatus.callSid}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
