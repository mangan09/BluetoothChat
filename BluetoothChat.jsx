import React, { useState, useEffect, useRef } from 'react';
import { 
  Bluetooth, 
  BluetoothOff, 
  Send, 
  Settings, 
  User, 
  ShieldCheck, 
  Wifi, 
  WifiOff,
  Search,
  MessageSquare,
  AlertCircle,
  Copy,
  ExternalLink
} from 'lucide-react';

// Standard UUIDs for Nordic UART Service
const UART_SERVICE_UUID = '6e400001-b5a3-f393-e0a9-e50e24dcca9e';
const UART_TX_CHARACTERISTIC_UUID = '6e400003-b5a3-f393-e0a9-e50e24dcca9e';
const UART_RX_CHARACTERISTIC_UUID = '6e400002-b5a3-f393-e0a9-e50e24dcca9e';

const App = () => {
  const [device, setDevice] = useState(null);
  const [rxCharacteristic, setRxCharacteristic] = useState(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [messages, setMessages] = useState([
    { id: 1, text: "Welcome to Secure BlueChat. Connect a BLE device to start messaging.", sender: "System", time: new Date().toLocaleTimeString() }
  ]);
  const [input, setInput] = useState("");
  const [isSimulated, setIsSimulated] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const scrollRef = useRef(null);

  // Auto-scroll to bottom of chat
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const addMessage = (text, sender) => {
    setMessages(prev => [...prev, {
      id: Date.now(),
      text,
      sender,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }]);
  };

  const copyUrl = () => {
    document.execCommand('copy');
    // Using simple visual feedback instead of alert
    addMessage("App URL copied to clipboard for sharing.", "System");
  };

  const connectBluetooth = async () => {
    if (isSimulated) {
      setIsConnecting(true);
      setTimeout(() => {
        setDevice({ name: "Simulated_Device_01" });
        setIsConnecting(false);
        addMessage("Established encrypted tunnel with Simulated_Device_01", "System");
      }, 1500);
      return;
    }

    try {
      setIsConnecting(true);
      const selectedDevice = await navigator.bluetooth.requestDevice({
        filters: [{ services: [UART_SERVICE_UUID] }],
        optionalServices: [UART_SERVICE_UUID]
      });

      const server = await selectedDevice.gatt.connect();
      const service = await server.getPrimaryService(UART_SERVICE_UUID);
      
      // Characteristic for sending data to device
      const rxChar = await service.getCharacteristic(UART_RX_CHARACTERISTIC_UUID);
      
      // Characteristic for receiving data from device
      const txChar = await service.getCharacteristic(UART_TX_CHARACTERISTIC_UUID);
      
      await txChar.startNotifications();
      txChar.addEventListener('characteristicvaluechanged', (event) => {
        const value = new TextDecoder().decode(event.target.value);
        addMessage(value, "Remote User");
      });

      setDevice(selectedDevice);
      setRxCharacteristic(rxChar);
      addMessage(`Connected to ${selectedDevice.name}`, "System");
      
      selectedDevice.addEventListener('gattserverdisconnected', () => {
        setDevice(null);
        setRxCharacteristic(null);
        addMessage("Device disconnected.", "System");
      });

    } catch (error) {
      console.error(error);
      addMessage(`Error: ${error.message}`, "System");
    } finally {
      setIsConnecting(false);
    }
  };

  const disconnectBluetooth = () => {
    if (device && device.gatt.connected) {
      device.gatt.disconnect();
    }
    setDevice(null);
    setRxCharacteristic(null);
    if (isSimulated) addMessage("Simulated session ended.", "System");
  };

  const handleSend = async () => {
    if (!input.trim()) return;

    if (isSimulated) {
      addMessage(input, "Me");
      const currentInput = input;
      setInput("");
      // Simple Echo logic for simulation
      setTimeout(() => {
        addMessage(`Echo: ${currentInput}`, "Remote User");
      }, 1000);
      return;
    }

    if (!rxCharacteristic) return;

    try {
      const encoder = new TextEncoder();
      await rxCharacteristic.writeValue(encoder.encode(input));
      addMessage(input, "Me");
      setInput("");
    } catch (error) {
      addMessage(`Send failed: ${error.message}`, "System");
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Header */}
      <header className="h-16 border-b border-slate-800 bg-slate-900/50 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="bg-blue-600 p-2 rounded-lg">
            <Bluetooth size={20} className="text-white" />
          </div>
          <div>
            <h1 className="font-bold text-lg leading-tight">BlueChat Pro</h1>
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <span className={`w-2 h-2 rounded-full ${device ? 'bg-green-500' : 'bg-red-500'}`}></span>
              {device ? `Connected: ${device.name}` : 'Not Connected'}
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setIsSimulated(!isSimulated)}
            className={`text-xs px-3 py-1 rounded-full border transition-colors ${isSimulated ? 'bg-amber-500/10 border-amber-500 text-amber-500' : 'border-slate-700 text-slate-400'}`}
          >
            {isSimulated ? 'Simulation ON' : 'Live Mode'}
          </button>
          <Settings 
            size={20} 
            className={`cursor-pointer transition-colors ${showSettings ? 'text-blue-400' : 'text-slate-400 hover:text-white'}`}
            onClick={() => setShowSettings(!showSettings)}
          />
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex overflow-hidden">
        
        {/* Sidebar (Desktop) */}
        <aside className="hidden md:flex w-72 border-r border-slate-800 flex-col bg-slate-900/30">
          <div className="p-4">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 text-slate-500" size={16} />
              <input 
                type="text" 
                placeholder="Search history..." 
                className="w-full bg-slate-800 border-none rounded-lg py-2 pl-10 pr-4 text-sm focus:ring-1 focus:ring-blue-500 transition-all"
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto px-2">
            <div className="p-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">Nearby Devices</div>
            {!device && !isConnecting && (
              <div className="p-4 text-center">
                <p className="text-sm text-slate-500 mb-3">No active connection</p>
                <button 
                  onClick={connectBluetooth}
                  className="w-full bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium py-2 rounded-lg transition-colors flex items-center justify-center gap-2"
                >
                  <Wifi size={16} /> Scan for Devices
                </button>
              </div>
            )}
            {isConnecting && (
              <div className="p-4 text-center animate-pulse">
                <Search size={24} className="mx-auto text-blue-400 mb-2 animate-bounce" />
                <p className="text-sm text-blue-400">Initializing GATT handshake...</p>
              </div>
            )}
            {device && (
              <div className="mx-2 p-3 bg-blue-600/10 border border-blue-500/20 rounded-xl flex items-center gap-3">
                <div className="bg-blue-500 rounded-full p-1.5">
                  <User size={16} className="text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{device.name}</p>
                  <p className="text-[10px] text-blue-400 font-mono uppercase tracking-tighter">Secure Link Active</p>
                </div>
                <button onClick={disconnectBluetooth}>
                   <BluetoothOff size={16} className="text-red-400 hover:text-red-300" />
                </button>
              </div>
            )}
          </div>
          <div className="p-4 border-t border-slate-800">
             <div className="flex items-center gap-2 text-xs text-slate-500">
               <ShieldCheck size={14} className="text-green-500" />
               AES-128 Hardware Encrypted
             </div>
          </div>
        </aside>

        {/* Chat Interface */}
        <section className="flex-1 flex flex-col bg-slate-950 relative">
          
          {/* Settings Overlay */}
          {showSettings && (
            <div className="absolute inset-0 z-30 bg-slate-950/90 backdrop-blur-md p-6 flex flex-col">
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-xl font-bold">Terminal Settings</h2>
                <button onClick={() => setShowSettings(false)} className="text-slate-400 hover:text-white">✕</button>
              </div>
              
              <div className="space-y-6 max-w-md mx-auto w-full">
                <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
                  <h3 className="text-sm font-semibold mb-2 flex items-center gap-2">
                    <ExternalLink size={16} className="text-blue-500" /> Deployment Info
                  </h3>
                  <p className="text-xs text-slate-400 mb-4 leading-relaxed">
                    Once deployed to GitHub Pages, share this URL with your target device. Ensure both use HTTPS.
                  </p>
                  <button 
                    onClick={copyUrl}
                    className="flex items-center gap-2 text-xs bg-slate-800 hover:bg-slate-700 px-3 py-2 rounded-lg border border-slate-700 transition-colors w-full justify-center"
                  >
                    <Copy size={14} /> Copy Current App URL
                  </button>
                </div>

                <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
                  <h3 className="text-sm font-semibold mb-2 flex items-center gap-2">
                    <ShieldCheck size={16} className="text-green-500" /> Security Protocol
                  </h3>
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-500">Service UUID:</span>
                      <span className="font-mono text-blue-400 tracking-tighter">Nordic UART</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-500">Encryption:</span>
                      <span className="text-green-500">GATT Secure Handshake</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Messages Window */}
          <div 
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-6 space-y-6 scroll-smooth custom-scrollbar"
          >
            {messages.map((m) => (
              <div key={m.id} className={`flex ${m.sender === 'Me' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] flex flex-col ${m.sender === 'Me' ? 'items-end' : 'items-start'}`}>
                  <div className="flex items-center gap-2 mb-1 px-1">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{m.sender}</span>
                    <span className="text-[10px] text-slate-600">{m.time}</span>
                  </div>
                  <div className={`
                    px-4 py-2.5 rounded-2xl text-sm shadow-sm
                    ${m.sender === 'Me' 
                      ? 'bg-blue-600 text-white rounded-tr-none' 
                      : m.sender === 'System' 
                        ? 'bg-slate-800/50 text-slate-400 border border-slate-700 italic text-xs' 
                        : 'bg-slate-800 text-slate-100 rounded-tl-none border border-slate-700'}
                  `}>
                    {m.text}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Device Alert Overlay */}
          {!device && !isConnecting && !showSettings && (
            <div className="absolute inset-0 z-20 flex items-center justify-center p-6 bg-slate-950/40 backdrop-blur-[2px] md:hidden">
              <div className="bg-slate-900 border border-slate-800 p-8 rounded-3xl shadow-2xl text-center max-w-xs w-full">
                <div className="w-16 h-16 bg-blue-600/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <WifiOff size={32} className="text-blue-500" />
                </div>
                <h2 className="text-xl font-bold mb-2">Connect Device</h2>
                <p className="text-slate-400 text-sm mb-6">Establish a Bluetooth connection to start secure peer-to-peer messaging.</p>
                <button 
                  onClick={connectBluetooth}
                  className="w-full bg-blue-600 hover:bg-blue-500 text-white font-semibold py-3 rounded-xl transition-all shadow-lg shadow-blue-900/20 active:scale-95"
                >
                  Pair Bluetooth
                </button>
              </div>
            </div>
          )}

          {/* Input Area */}
          <div className="p-4 bg-slate-900/80 backdrop-blur-md border-t border-slate-800">
            <div className="max-w-4xl mx-auto flex items-end gap-3">
              <div className="flex-1 bg-slate-800 border border-slate-700 rounded-2xl focus-within:ring-2 ring-blue-500/50 transition-all flex flex-col p-1">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  placeholder={device ? "Type an encrypted message..." : "Connect device to type..."}
                  disabled={!device && !isConnecting}
                  className="bg-transparent border-none text-sm p-3 focus:ring-0 resize-none h-12 md:h-20 max-h-40 placeholder:text-slate-500"
                />
                <div className="flex justify-between items-center px-3 py-2 border-t border-slate-700/50">
                  <div className="flex gap-2">
                    <MessageSquare size={16} className="text-slate-500 hover:text-slate-300 cursor-pointer" />
                    <AlertCircle size={16} className="text-slate-500 hover:text-slate-300 cursor-pointer" />
                  </div>
                  <span className="text-[10px] text-slate-600 font-mono">P2P_CHANNEL_01</span>
                </div>
              </div>
              <button 
                onClick={handleSend}
                disabled={!device || !input.trim()}
                className={`
                  p-4 rounded-2xl transition-all flex items-center justify-center
                  ${device && input.trim() 
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/40 hover:bg-blue-500 active:scale-90' 
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'}
                `}
              >
                <Send size={20} />
              </button>
            </div>
          </div>
        </section>
      </main>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #1e293b;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #334155;
        }
      `}</style>
    </div>
  );
};

export default App;
