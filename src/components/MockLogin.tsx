import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Truck, LogIn, UserPlus, CheckCircle } from 'lucide-react';

export interface MockUser {
  name: string;
  phone: string;
}

interface MockLoginProps {
  onLogin: (user: MockUser) => void;
}

// Company employee database (phone → name)
const COMPANY_EMPLOYEES: Record<string, string> = {
  "3121234567": "Juan Pérez",
  "3122345678": "Carlos López",
  "3123456789": "María García",
  "3124567890": "Roberto Sánchez",
  "3125678901": "Ana Martínez",
};

// Pre-registered app users (phone → password)
const registeredUsers: Record<string, string> = {
  "3121234567": "1234",
  "3122345678": "1234",
};

const MockLogin = ({ onLogin }: MockLoginProps) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [detectedName, setDetectedName] = useState('');

  useEffect(() => {
    const clean = phone.replace(/\D/g, '');
    setDetectedName(COMPANY_EMPLOYEES[clean] || '');
    setError('');
  }, [phone]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = phone.replace(/\D/g, '');
    setError('');

    if (mode === 'register') {
      if (!COMPANY_EMPLOYEES[cleanPhone]) {
        setError('Número no encontrado en la base de datos de la empresa.');
        return;
      }
      if (!password || password.length < 4) {
        setError('La contraseña debe tener al menos 4 caracteres.');
        return;
      }
      if (registeredUsers[cleanPhone]) {
        setError('Este número ya está registrado. Inicia sesión.');
        return;
      }
      registeredUsers[cleanPhone] = password;
      setSuccess(`Registro exitoso para ${COMPANY_EMPLOYEES[cleanPhone]}. Ahora inicia sesión.`);
      setMode('login');
      setPassword('');
    } else {
      if (!registeredUsers[cleanPhone]) {
        setError('Número no registrado. Regístrate primero.');
        return;
      }
      if (registeredUsers[cleanPhone] !== password) {
        setError('Contraseña incorrecta.');
        return;
      }
      const name = COMPANY_EMPLOYEES[cleanPhone] || 'Operador';
      onLogin({ name, phone: cleanPhone });
    }
  };

  return (
    <div className="flex items-center justify-center min-h-[55vh]">
      <Card className="w-full max-w-md border-border">
        <CardHeader className="text-center pb-4">
          <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
            <Truck className="w-7 h-7 text-primary" />
          </div>
          <CardTitle className="text-lg">{mode === 'register' ? 'Registro de Operador' : 'Inicio de Sesión'}</CardTitle>
          <p className="text-sm text-muted-foreground mt-1">Hutchison Ports Lázaro Cárdenas</p>
        </CardHeader>
        <CardContent>
          {success && (
            <div className="flex items-center gap-2 p-3 mb-3 rounded-lg bg-accent/10 border border-accent/30">
              <CheckCircle className="w-4 h-4 text-accent" />
              <p className="text-sm text-accent">{success}</p>
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="phone" className="text-xs">Teléfono (WhatsApp)</Label>
              <Input id="phone" value={phone} onChange={e => setPhone(e.target.value)} placeholder="3121234567" required />
              {mode === 'register' && detectedName && (
                <p className="text-xs text-accent font-medium">✓ Empleado encontrado: {detectedName}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-xs">Contraseña</Label>
              <Input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••" required />
            </div>
            {error && <p className="text-xs text-destructive">{error}</p>}
            <Button type="submit" className="w-full gap-2 mt-2">
              {mode === 'register' ? <UserPlus className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
              {mode === 'register' ? 'Registrarse' : 'Iniciar Sesión'}
            </Button>
            <p className="text-center text-xs text-muted-foreground pt-1">
              {mode === 'register' ? '¿Ya tienes cuenta?' : '¿No tienes cuenta?'}{' '}
              <button type="button" onClick={() => { setMode(mode === 'register' ? 'login' : 'register'); setError(''); setSuccess(''); }} className="text-primary hover:underline font-medium">
                {mode === 'register' ? 'Iniciar Sesión' : 'Regístrate'}
              </button>
            </p>
            {mode === 'login' && (
              <p className="text-center text-[10px] text-muted-foreground">Demo: 3121234567 / 1234</p>
            )}
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default MockLogin;
