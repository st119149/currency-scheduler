import React, { useState } from 'react';
import { getServerPublicKey, getServerSignedMessage, savePublicKey, verifyClientSignature } from '../services/api';

// --- Pure browser RSA using Web Crypto API ---
async function generateClientKeyPair() {
  const keyPair = await window.crypto.subtle.generateKey(
    { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true, ['sign', 'verify']
  );
  const pubKeyData = await window.crypto.subtle.exportKey('spki', keyPair.publicKey);
  const privKeyData = await window.crypto.subtle.exportKey('pkcs8', keyPair.privateKey);
  return {
    publicKey: arrayBufferToPem(pubKeyData, 'PUBLIC KEY'),
    privateKeyObj: keyPair.privateKey,
    privateKeyPem: arrayBufferToPem(privKeyData, 'PRIVATE KEY'),
  };
}

async function signWithPrivateKey(privateKey: CryptoKey, message: string): Promise<string> {
  const encoded = new TextEncoder().encode(message);
  const sig = await window.crypto.subtle.sign('RSASSA-PKCS1-v1_5', privateKey, encoded);
  return btoa(String.fromCharCode(...new Uint8Array(sig)));
}

async function verifyWithPublicKeyPem(publicKeyPem: string, message: string, signatureB64: string): Promise<boolean> {
  try {
    const keyData = pemToArrayBuffer(publicKeyPem);
    const pubKey = await window.crypto.subtle.importKey(
      'spki', keyData,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false, ['verify']
    );
    const sigBytes = Uint8Array.from(atob(signatureB64), c => c.charCodeAt(0));
    const msgBytes = new TextEncoder().encode(message);
    return await window.crypto.subtle.verify('RSASSA-PKCS1-v1_5', pubKey, sigBytes, msgBytes);
  } catch { return false; }
}

function arrayBufferToPem(buffer: ArrayBuffer, label: string): string {
  const b64 = btoa(String.fromCharCode(...new Uint8Array(buffer)));
  const lines = b64.match(/.{1,64}/g)?.join('\n') || b64;
  return `-----BEGIN ${label}-----\n${lines}\n-----END ${label}-----`;
}

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const b64 = pem.replace(/-----BEGIN [^-]+-----|-----END [^-]+-----|\n/g, '');
  const binary = atob(b64);
  return Uint8Array.from(binary, c => c.charCodeAt(0)).buffer;
}

// ---- UI Components ----
const Section: React.FC<{ title: string; badge: string; color: string; children: React.ReactNode }> = ({ title, badge, color, children }) => (
  <div style={{ background: '#1e293b', border: `1px solid ${color}40`, borderRadius: 12, padding: 24, marginBottom: 24 }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
      <span style={{ background: color + '20', color, padding: '4px 12px', borderRadius: 20, fontSize: 12, fontWeight: 700 }}>{badge}</span>
      <h2 style={{ color: '#f1f5f9', margin: 0, fontSize: 18 }}>{title}</h2>
    </div>
    {children}
  </div>
);

const Btn: React.FC<{ onClick: () => void; disabled?: boolean; color?: string; children: React.ReactNode }> = ({ onClick, disabled, color = '#2563eb', children }) => (
  <button onClick={onClick} disabled={disabled} style={{
    background: disabled ? '#334155' : color, color: '#fff', border: 'none',
    borderRadius: 8, padding: '9px 18px', cursor: disabled ? 'not-allowed' : 'pointer',
    fontSize: 13, fontWeight: 600, opacity: disabled ? 0.6 : 1,
  }}>{children}</button>
);

const StatusBadge: React.FC<{ valid: boolean | null }> = ({ valid }) => {
  if (valid === null) return null;
  return (
    <span style={{
      display: 'inline-block', padding: '6px 16px', borderRadius: 8, fontWeight: 700, fontSize: 14,
      background: valid ? '#16a34a20' : '#dc262620',
      color: valid ? '#4ade80' : '#f87171',
      border: `1px solid ${valid ? '#16a34a40' : '#dc262640'}`,
    }}>
      {valid ? '✓ Signature Valid' : '✗ Signature Invalid'}
    </span>
  );
};

export default function SignaturePage() {
  // Scenario 1 state
  const [clientKeys, setClientKeys] = useState<{ publicKey: string; privateKeyObj: CryptoKey; privateKeyPem: string } | null>(null);
  const [clientMessage, setClientMessage] = useState('Hello, I am signing this message!');
  const [clientSignature, setClientSignature] = useState('');
  const [clientVerifyResult, setClientVerifyResult] = useState<boolean | null>(null);
  const [s1Status, setS1Status] = useState('');
  const [keySaved, setKeySaved] = useState(false);

  // Scenario 2 state
  const [serverPublicKey, setServerPublicKey] = useState('');
  const [serverData, setServerData] = useState<{ message: string; signature: string; publicKey: string } | null>(null);
  const [clientVerifyServer, setClientVerifyServer] = useState<boolean | null>(null);

  // Scenario 1 handlers
  const handleGenerateKeys = async () => {
    setS1Status('Generating RSA-2048 key pair...');
    const keys = await generateClientKeyPair();
    setClientKeys(keys);
    setClientSignature('');
    setClientVerifyResult(null);
    setKeySaved(false);
    setS1Status('Key pair generated!');
  };

  const handleSaveKey = async () => {
    if (!clientKeys) return;
    setS1Status('Saving public key to server...');
    try {
      await savePublicKey(clientKeys.publicKey);
      setKeySaved(true);
      setS1Status('Public key registered on server ✓');
    } catch { setS1Status('Failed to save key'); }
  };

  const handleSign = async () => {
    if (!clientKeys) return;
    setS1Status('Signing message with private key...');
    const sig = await signWithPrivateKey(clientKeys.privateKeyObj, clientMessage);
    setClientSignature(sig);
    setClientVerifyResult(null);
    setS1Status('Message signed ✓');
  };

  const handleClientVerify = async () => {
    if (!clientSignature || !clientKeys) return;
    setS1Status('Sending to server for verification...');
    try {
      const result = await verifyClientSignature({ message: clientMessage, signature: clientSignature, publicKey: clientKeys.publicKey });
      setClientVerifyResult(result.valid);
      setS1Status(result.status);
    } catch { setS1Status('Verification request failed'); }
  };

  // Scenario 2 handlers
  const handleGetServerKey = async () => {
    const data = await getServerPublicKey();
    setServerPublicKey(data.publicKey);
    setClientVerifyServer(null);
  };

  const handleGetSignedMessage = async () => {
    const data = await getServerSignedMessage();
    setServerData(data);
    setClientVerifyServer(null);
  };

  const handleVerifyServer = async () => {
    if (!serverData) return;
    const valid = await verifyWithPublicKeyPem(serverData.publicKey, serverData.message, serverData.signature);
    setClientVerifyServer(valid);
  };

  const inputStyle = {
    width: '100%', background: '#0f172a', border: '1px solid #334155',
    borderRadius: 8, padding: '10px 14px', color: '#f1f5f9',
    fontSize: 13, boxSizing: 'border-box' as const, fontFamily: 'monospace',
  };

  return (
    <div style={{ maxWidth: 900, margin: '0 auto', fontFamily: 'system-ui, sans-serif' }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ color: '#f1f5f9', margin: 0, fontSize: 26, fontWeight: 700 }}>✍️ Digital Signature Demo</h1>
        <p style={{ color: '#64748b', margin: '8px 0 0' }}>RSA-2048 + SHA-256 asymmetric cryptography</p>
      </div>

      {/* Scenario 1 */}
      <Section title="Client Signs → Server Verifies" badge="Scenario 1" color="#7c3aed">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div>
            <p style={{ color: '#94a3b8', margin: '0 0 12px', fontSize: 13 }}>
              <strong style={{ color: '#c4b5fd' }}>Step 1:</strong> Generate RSA key pair in browser
            </p>
            <Btn onClick={handleGenerateKeys} color="#7c3aed">Generate Key Pair</Btn>
            {clientKeys && (
              <div style={{ marginTop: 12 }}>
                <div style={{ color: '#64748b', fontSize: 11, marginBottom: 4 }}>Your Public Key (PEM):</div>
                <textarea readOnly value={clientKeys.publicKey} rows={5} style={{ ...inputStyle, resize: 'none' }} />
                <div style={{ marginTop: 8 }}>
                  <Btn onClick={handleSaveKey} color="#6d28d9" disabled={keySaved}>
                    {keySaved ? '✓ Key Saved on Server' : 'Save Public Key to Server'}
                  </Btn>
                </div>
              </div>
            )}
          </div>

          <div>
            <p style={{ color: '#94a3b8', margin: '0 0 12px', fontSize: 13 }}>
              <strong style={{ color: '#c4b5fd' }}>Step 2–4:</strong> Sign message, send to server
            </p>
            <div style={{ marginBottom: 8 }}>
              <div style={{ color: '#64748b', fontSize: 11, marginBottom: 4 }}>Message to sign:</div>
              <textarea
                value={clientMessage}
                onChange={e => setClientMessage(e.target.value)}
                rows={3}
                style={{ ...inputStyle, resize: 'vertical' }}
              />
            </div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
              <Btn onClick={handleSign} disabled={!clientKeys} color="#7c3aed">Sign Message</Btn>
              <Btn onClick={handleClientVerify} disabled={!clientSignature} color="#2563eb">Server Verify</Btn>
            </div>
            {clientSignature && (
              <div>
                <div style={{ color: '#64748b', fontSize: 11, marginBottom: 4 }}>Signature (base64):</div>
                <textarea readOnly value={clientSignature} rows={3} style={{ ...inputStyle, resize: 'none', fontSize: 11 }} />
              </div>
            )}
          </div>
        </div>

        {s1Status && (
          <div style={{ marginTop: 12, padding: '10px 14px', background: '#0f172a', borderRadius: 8, color: '#94a3b8', fontSize: 13 }}>
            📋 {s1Status}
          </div>
        )}
        {clientVerifyResult !== null && (
          <div style={{ marginTop: 12 }}><StatusBadge valid={clientVerifyResult} /></div>
        )}
      </Section>

      {/* Scenario 2 */}
      <Section title="Server Signs → Client Verifies" badge="Scenario 2" color="#2563eb">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div>
            <p style={{ color: '#94a3b8', margin: '0 0 12px', fontSize: 13 }}>
              <strong style={{ color: '#93c5fd' }}>Step 1–2:</strong> Get server public key & signed message
            </p>
            <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
              <Btn onClick={handleGetServerKey} color="#1d4ed8">Get Public Key</Btn>
              <Btn onClick={handleGetSignedMessage} color="#2563eb">Get Signed Message</Btn>
            </div>
            {serverPublicKey && (
              <div>
                <div style={{ color: '#64748b', fontSize: 11, marginBottom: 4 }}>Server Public Key:</div>
                <textarea readOnly value={serverPublicKey} rows={5} style={{ ...inputStyle, resize: 'none', fontSize: 11 }} />
              </div>
            )}
          </div>

          <div>
            <p style={{ color: '#94a3b8', margin: '0 0 12px', fontSize: 13 }}>
              <strong style={{ color: '#93c5fd' }}>Step 3–5:</strong> Client verifies locally
            </p>
            {serverData && (
              <div>
                <div style={{ marginBottom: 8 }}>
                  <div style={{ color: '#64748b', fontSize: 11, marginBottom: 4 }}>Message from server:</div>
                  <div style={{ ...inputStyle, padding: '8px 12px', borderRadius: 6 }}>{serverData.message}</div>
                </div>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ color: '#64748b', fontSize: 11, marginBottom: 4 }}>Signature:</div>
                  <textarea readOnly value={serverData.signature} rows={2} style={{ ...inputStyle, resize: 'none', fontSize: 10 }} />
                </div>
                <Btn onClick={handleVerifyServer} color="#2563eb">Verify Locally (in Browser)</Btn>
              </div>
            )}
            {!serverData && <div style={{ color: '#475569', fontSize: 13 }}>Click "Get Signed Message" first</div>}
          </div>
        </div>

        {clientVerifyServer !== null && (
          <div style={{ marginTop: 16 }}>
            <StatusBadge valid={clientVerifyServer} />
            <div style={{ color: '#64748b', fontSize: 12, marginTop: 8 }}>
              ℹ️ Verification performed in-browser using Web Crypto API
            </div>
          </div>
        )}
      </Section>
    </div>
  );
}
