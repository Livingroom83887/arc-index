"use client";
import { useEffect, useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { parseEther, formatEther } from "viem";
import { ConnectButton } from "./ConnectButton";

const ADDR = (process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || "0x0") as `0x${string}`;
const ABI = [
  { name: "create", type: "function", stateMutability: "nonpayable", inputs: [{ name: "name", type: "string" }, { name: "components", type: "string[]" }, { name: "weights", type: "uint16[]" }, { name: "navPerShare", type: "uint256" }], outputs: [] },
  { name: "buy", type: "function", stateMutability: "payable", inputs: [{ name: "id", type: "uint256" }, { name: "numShares", type: "uint256" }], outputs: [] },
  { name: "sell", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }, { name: "numShares", type: "uint256" }], outputs: [] },
  { name: "getIndex", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ type: "tuple", components: [{ name: "name", type: "string" }, { name: "components", type: "string[]" }, { name: "weights", type: "uint16[]" }, { name: "navPerShare", type: "uint256" }, { name: "totalShares", type: "uint256" }, { name: "reserve", type: "uint256" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "sharesOf", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }, { name: "u", type: "address" }], outputs: [{ type: "uint256" }] },
  { name: "totalIndexes", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;

export default function App() {
  const { address, isConnected } = useAccount();
  const [tab, setTab] = useState<"view"|"create">("view");
  const [viewId, setViewId] = useState("0");
  const [num, setNum] = useState("10");
  const [form, setForm] = useState({ name: "", comps: "BTC,ETH,USDC", weights: "40,40,20", nav: "1" });
  const { data: total, refetch: rTotal } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalIndexes" });
  const { data: ix, refetch: rIx } = useReadContract({ address: ADDR, abi: ABI, functionName: "getIndex", args: [BigInt(viewId||"0")] });
  const { data: myShares, refetch: rS } = useReadContract({ address: ADDR, abi: ABI, functionName: "sharesOf", args: ix && address ? [BigInt(viewId), address] : undefined, query: { enabled: !!ix && !!address } });
  const { writeContract, data: txHash, isPending, reset } = useWriteContract();
  const { isSuccess, isLoading: isConfirming } = useWaitForTransactionReceipt({ hash: txHash, query: { enabled: !!txHash } });
  useEffect(() => { if(!isSuccess) return; rTotal(); rIx(); rS(); reset(); setForm({name:"",comps:"BTC,ETH,USDC",weights:"40,40,20",nav:"1"}); setTab("view"); }, [isSuccess]); // eslint-disable-line
  const busy = isPending || isConfirming;

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col">
      <header className="border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3"><span className="text-2xl">📊</span><span className="font-bold text-lg">Arc Index</span><span className="text-xs bg-blue-500/20 text-blue-400 border border-blue-500/30 px-2 py-0.5 rounded-full">{total?.toString() ?? "0"} indexes</span></div>
        <ConnectButton />
      </header>
      <main className="flex-1 max-w-xl mx-auto w-full px-4 py-8 space-y-6">
        <div className="text-center"><h1 className="text-4xl font-extrabold bg-gradient-to-br from-blue-400 to-cyan-500 bg-clip-text text-transparent">Index Basket 📊</h1><p className="text-gray-400 text-sm mt-1">Buy a basket in one click</p></div>
        {busy && <div className="text-center text-sm text-blue-400 bg-blue-500/10 border border-blue-500/20 rounded-xl py-3 animate-pulse">{isPending ? "Confirm in wallet..." : "Processing..."}</div>}
        <div className="flex gap-2">{(["view","create"] as const).map(t => <button key={t} onClick={() => setTab(t)} className={`flex-1 py-2 rounded-xl text-sm font-semibold capitalize transition-all ${tab===t?"bg-blue-500 text-white":"bg-gray-800 text-gray-400 hover:bg-gray-700"}`}>{t==="create"?"Create Index":"Trade"}</button>)}</div>
        {tab === "create" && <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
          <div className="space-y-1"><label className="text-xs text-gray-500 uppercase tracking-wider">Name</label><input value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))} placeholder="Top 3 Index" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue-500" /></div>
          <div className="space-y-1"><label className="text-xs text-gray-500 uppercase tracking-wider">Components (comma)</label><input value={form.comps} onChange={e=>setForm(f=>({...f,comps:e.target.value}))} className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue-500" /></div>
          <div className="grid grid-cols-2 gap-3"><div className="space-y-1"><label className="text-xs text-gray-500 uppercase tracking-wider">Weights (comma)</label><input value={form.weights} onChange={e=>setForm(f=>({...f,weights:e.target.value}))} className="w-full bg-gray-800 border border-gray-700 rounded-xl px-3 py-2.5 text-sm focus:outline-none" /></div><div className="space-y-1"><label className="text-xs text-gray-500 uppercase tracking-wider">NAV/Share (USDC)</label><input value={form.nav} onChange={e=>setForm(f=>({...f,nav:e.target.value}))} type="number" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-3 py-2.5 text-sm focus:outline-none" /></div></div>
          <button onClick={()=>{const c=form.comps.split(",").map(s=>s.trim()).filter(Boolean);const w=form.weights.split(",").map(s=>Number(s.trim())).filter(x=>x>0);writeContract({address:ADDR,abi:ABI,functionName:"create",args:[form.name,c,w,parseEther(form.nav||"0")]});}} disabled={!isConnected||busy||!form.name} className="w-full py-3 font-bold rounded-xl bg-gradient-to-r from-blue-500 to-cyan-500 text-white hover:opacity-90 disabled:opacity-40">{busy?"...":"Create Index 📊"}</button>
        </div>}
        {tab === "view" && <div className="space-y-4">
          <input value={viewId} onChange={e=>setViewId(e.target.value)} placeholder="Index ID" type="number" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue-500" />
          {ix && <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
            <div className="flex justify-between items-start"><h3 className="font-bold text-lg">{ix.name}</h3><span className="text-blue-400 font-bold">{formatEther(ix.navPerShare)} / share</span></div>
            <div className="flex flex-wrap gap-2">{ix.components.map((c,i)=><span key={i} className="text-xs bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-1 rounded-full">{c} {ix.weights[i]}%</span>)}</div>
            {myShares !== undefined && myShares > 0n && <div className="text-center text-sm text-blue-400">You own {myShares.toString()} shares</div>}
            <div className="flex gap-2"><input value={num} onChange={e=>setNum(e.target.value)} type="number" className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-3 py-2 text-sm focus:outline-none" /><button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"buy",args:[BigInt(viewId),BigInt(num||"0")],value:ix.navPerShare*BigInt(num||"0")/parseEther("1")})} disabled={!isConnected||busy} className="px-3 py-2 bg-blue-500 text-white font-bold rounded-xl hover:bg-blue-400 disabled:opacity-40 text-sm">{busy?"...":"Buy"}</button><button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"sell",args:[BigInt(viewId),BigInt(num||"0")]})} disabled={!isConnected||busy||!myShares} className="px-3 py-2 bg-gray-700 text-white font-bold rounded-xl hover:bg-gray-600 disabled:opacity-40 text-sm">{busy?"...":"Sell"}</button></div>
          </div>}
        </div>}
      </main>
      <footer className="border-t border-gray-800 py-4 text-center text-gray-600 text-xs">Built on <a href="https://arc.network" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">Arc Network</a></footer>
    </div>
  );
}
