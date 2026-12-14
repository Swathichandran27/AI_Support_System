import React, {
  useState,
  useEffect,
  useCallback,
} from 'react';

import {
  ComputerDesktopIcon,
  PlusCircleIcon,
  ArrowPathIcon,
  ShieldCheckIcon,
  ClipboardDocumentIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline';

import { useAuth } from '../../context/AuthContext';
import { endpointService } from '../../services/endpointService';

const DeviceManagement = () => {
  const { user } = useAuth();

  const [devices, setDevices] = useState([]);
  const [deviceName, setDeviceName] = useState('');
  const [credentials, setCredentials] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const isEmployee = user?.role === 'Employee';

  const loadDevices = useCallback(async () => {
    if (!isEmployee) return;

    setLoading(true);

    try {
      const response = await endpointService.getMyDevices();

      setDevices(
        Array.isArray(response)
          ? response
          : response?.content || []
      );

      setError('');
    } catch (err) {
      setError(err.message || 'Unable to load devices.');
    } finally {
      setLoading(false);
    }
  }, [isEmployee]);

  useEffect(() => {
    loadDevices();
  }, [loadDevices]);

  const registerDevice = async (event) => {
    event.preventDefault();

    if (busy || !deviceName.trim() || !isEmployee) return;

    setBusy(true);
    setError('');
    setMessage('');
    setCredentials(null);

    try {
      const response = await endpointService.registerDevice(
        deviceName.trim()
      );

      setCredentials({
        deviceId: response.deviceId,
        deviceToken: response.deviceToken,
      });

      setDeviceName('');

      setMessage(
        'Device registered successfully. Configure the endpoint agent using the credentials below.'
      );

      await loadDevices();
    } catch (err) {
      setError(err.message || 'Device registration failed.');
    } finally {
      setBusy(false);
    }
  };

  const deactivateDevice = async (deviceId) => {
    if (busy || !isEmployee) return;

    const confirmed = window.confirm(
      'Deactivate this device? Its endpoint credentials will stop working. Do not deactivate a device while an execution is in progress.'
    );

    if (!confirmed) return;

    setBusy(true);
    setError('');
    setMessage('');

    try {
      await endpointService.deactivateDevice(deviceId);

      if (credentials?.deviceId === deviceId) {
        setCredentials(null);
      }

      setMessage('Device deactivated successfully.');

      await loadDevices();
    } catch (err) {
      setError(err.message || 'Device deactivation failed.');
    } finally {
      setBusy(false);
    }
  };

  const copyText = async (value, label) => {
    try {
      await navigator.clipboard.writeText(value);
      setMessage(`${label} copied. Keep device credentials private.`);
    } catch {
      setError('Clipboard unavailable. Copy the value manually.');
    }
  };

  const formatDate = (value) => {
    if (!value) return 'Not connected yet';

    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? value
      : date.toLocaleString();
  };

  if (!isEmployee) {
    return (
      <div className="p-6 rounded-2xl bg-white/5 text-white/60">
        Device management is available to employee accounts only.
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">

      <div className="flex items-center justify-between gap-4 flex-wrap">

        <div>
          <h1 className="text-3xl font-bold text-white">
            My Devices
          </h1>

          <p className="text-white/50 text-sm mt-2">
            Register and manage Windows devices for AI-assisted
            IT support.
          </p>
        </div>

        <button
          onClick={loadDevices}
          disabled={busy || loading}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/70"
        >
          <ArrowPathIcon
            className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`}
          />

          Refresh
        </button>

      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-sm">
          {error}
        </div>
      )}

      {message && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-sm">
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

        {[
          ['Registered Devices', devices.length],
          [
            'Active Devices',
            devices.filter((device) => device.active === true).length,
          ],
          [
            'Deactivated Devices',
            devices.filter((device) => device.active === false).length,
          ],
        ].map(([label, value]) => (
          <div
            key={label}
            className="bg-white/5 border border-white/10 rounded-2xl p-5"
          >
            <p className="text-sm text-white/50">
              {label}
            </p>

            <p className="text-3xl font-bold text-cyan-300 mt-2">
              {value}
            </p>
          </div>
        ))}

      </div>

      <section className="bg-white/5 border border-white/10 rounded-2xl p-6">

        <div className="flex items-center gap-3 mb-4">

          <PlusCircleIcon className="w-6 h-6 text-cyan-400" />

          <h2 className="text-lg font-semibold text-white">
            Register a New Device
          </h2>

        </div>

        <form
          onSubmit={registerDevice}
          className="flex flex-col sm:flex-row gap-3"
        >

          <input
            type="text"
            value={deviceName}
            onChange={(event) =>
              setDeviceName(event.target.value)
            }
            placeholder="Enter your Windows computer name"
            maxLength={100}
            required
            disabled={busy}
            className="flex-1 bg-slate-900 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
          />

          <button
            type="submit"
            disabled={busy || !deviceName.trim()}
            className="px-5 py-3 rounded-xl bg-gradient-to-r from-cyan-600 to-emerald-600 text-white font-semibold text-sm disabled:opacity-40"
          >
            {busy ? 'Please wait...' : 'Register Windows Device'}
          </button>

        </form>

        <p className="text-xs text-white/40 mt-3">
          To find your computer name, run $env:COMPUTERNAME
          in Windows PowerShell.
        </p>

      </section>

      {credentials && (

        <section className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-6 space-y-4">

          <div className="flex items-center gap-2">

            <ExclamationTriangleIcon className="w-6 h-6 text-amber-400" />

            <h2 className="text-lg font-semibold text-amber-300">
              One-Time Device Credentials
            </h2>

          </div>

          <p className="text-sm text-white/60">
            The device token is displayed only after registration.
            Do not share it, commit it to Git or store it in browser
            localStorage.
          </p>

          {[
            ['Device ID', credentials.deviceId],
            ['Device Token', credentials.deviceToken],
          ].map(([label, value]) => (
            <div key={label}>

              <label className="text-xs text-white/50">
                {label}
              </label>

              <div className="flex items-center gap-2 mt-1">

                <input
                  readOnly
                  value={value || ''}
                  type={label === 'Device Token' ? 'password' : 'text'}
                  className="flex-1 min-w-0 p-3 bg-black/30 border border-white/10 rounded-lg text-white text-sm font-mono"
                />

                <button
                  onClick={() => copyText(value, label)}
                  className="p-3 bg-white/5 hover:bg-white/10 rounded-lg text-cyan-400"
                  title={`Copy ${label}`}
                >
                  <ClipboardDocumentIcon className="w-5 h-5" />
                </button>

              </div>
            </div>
          ))}

          <div className="bg-black/20 p-4 rounded-xl space-y-2">

            <h3 className="text-sm font-semibold text-white">
              Connect Your Endpoint Agent
            </h3>

            <p className="text-xs text-white/50">
              Open PowerShell in the endpoint-agent folder.
              Replace the placeholders with your device credentials.
              The token prompt hides your input.
            </p>

            <pre className="text-xs text-cyan-300 whitespace-pre-wrap break-all leading-relaxed">
{`$env:ENDPOINT_DEVICE_ID = "YOUR_DEVICE_ID"

$secureToken = Read-Host "Device token" -AsSecureString

$env:ENDPOINT_DEVICE_TOKEN = [System.Net.NetworkCredential]::new("", $secureToken).Password

Remove-Variable secureToken

python agent.py`}
            </pre>

            <p className="text-xs text-white/50">
              Use administrator PowerShell only when an approved
              remediation requires it.
            </p>

          </div>

          <button
            onClick={() => setCredentials(null)}
            className="px-4 py-2 bg-white/10 hover:bg-white/15 rounded-xl text-white text-sm"
          >
            Hide Credentials
          </button>

        </section>
      )}

      <section className="space-y-4">

        <h2 className="text-xl font-semibold text-white">
          Registered Devices
        </h2>

        {loading && (
          <p className="text-sm text-white/50">
            Loading devices...
          </p>
        )}

        {!loading && devices.length === 0 && (
          <div className="p-8 rounded-2xl border border-dashed border-white/15 text-center">

            <ComputerDesktopIcon className="w-12 h-12 text-white/20 mx-auto mb-3" />

            <p className="text-white/50">
              No registered devices yet.
            </p>

          </div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">

          {devices.map((device) => (

            <div
              key={device.deviceId}
              className="p-5 rounded-2xl bg-white/5 border border-white/10 space-y-4"
            >

              <div className="flex items-center justify-between gap-3">

                <div className="flex items-center gap-3">

                  <div className="p-3 rounded-xl bg-cyan-500/10">
                    <ComputerDesktopIcon className="w-7 h-7 text-cyan-400" />
                  </div>

                  <div>
                    <h3 className="font-semibold text-white break-all">
                      {device.deviceName}
                    </h3>

                    <p className="text-xs text-white/40">
                      {device.operatingSystem || 'Windows'}
                    </p>
                  </div>

                </div>

                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    device.active
                      ? 'bg-emerald-500/10 text-emerald-400'
                      : 'bg-red-500/10 text-red-400'
                  }`}
                >
                  {device.active ? 'Active' : 'Deactivated'}
                </span>

              </div>

              <div className="space-y-2 text-sm">

                <p className="text-white/40">
                  Device ID

                  <span className="block text-white/60 text-xs font-mono break-all mt-1">
                    {device.deviceId}
                  </span>
                </p>

                <p className="text-white/40">
                  Registered:{' '}

                  <span className="text-white/70">
                    {formatDate(device.registeredAt)}
                  </span>
                </p>

                <p className="text-white/40">
                  Last seen:{' '}

                  <span className="text-white/70">
                    {formatDate(device.lastSeenAt)}
                  </span>
                </p>

              </div>

              {device.active && (
                <button
                  disabled={busy}
                  onClick={() => deactivateDevice(device.deviceId)}
                  className="px-4 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-300 text-xs font-semibold disabled:opacity-40"
                >
                  Deactivate Device
                </button>
              )}

            </div>
          ))}

        </div>

      </section>

      <div className="flex items-start gap-3 rounded-2xl p-4 bg-cyan-500/5 border border-cyan-500/15">

        <ShieldCheckIcon className="w-6 h-6 text-cyan-400 shrink-0" />

        <div>

          <h3 className="text-sm font-semibold text-cyan-300">
            Device Security
          </h3>

          <p className="text-xs text-white/50 mt-1 leading-relaxed">
            Registering a device does not automatically execute
            commands. The endpoint agent must authenticate, receive
            an authorized request and obtain your consent.
            Remediation also requires trusted engineer approval.
            An active device registration does not necessarily mean
            the endpoint agent is currently online.
          </p>

        </div>

      </div>

    </div>
  );
};

export default DeviceManagement;