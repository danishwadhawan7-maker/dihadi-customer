"use client";

import Image from "next/image";
import { useState, useEffect, useCallback } from "react";
import {
  collection,
  addDoc,
  doc,
  deleteDoc,
  onSnapshot,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "./firebase";

const TRADES = [
  { name: "Plumbing", icon: "🔧" },
  { name: "Carpentry", icon: "🪚" },
  { name: "Painting", icon: "🎨" },
  { name: "Masonry", icon: "🧱" },
];

type PageState = "form" | "waiting" | "accepted";

interface JobInfo {
  id: string;
  trade: string;
  address: string;
  wage: number;
  status: string;
  customerName: string;
  customerPhone: string;
  customerLat: number | null;
  customerLng: number | null;
  workerName?: string;
  workerPhone?: string;
}

export default function CustomerPage() {
  const [pageState, setPageState] = useState<PageState>("form");
  const [trade, setTrade] = useState("");
  const [address, setAddress] = useState("");
  const [wage, setWage] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [jobInfo, setJobInfo] = useState<JobInfo | null>(null);
  const [gpsStatus, setGpsStatus] = useState("");

  const isValidPhone = useCallback((phone: string) => {
    return /^[0-9]{10}$/.test(phone);
  }, []);

  const getGps = useCallback(async (): Promise<{ lat: number; lng: number } | null> => {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        setGpsStatus("GPS not available");
        resolve(null);
        return;
      }
      setGpsStatus("Getting location...");
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setGpsStatus("");
          resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        },
        () => {
          setGpsStatus("Could not get location");
          resolve(null);
        },
        { timeout: 10000 }
      );
    });
  }, []);

  useEffect(() => {
    if (!jobInfo?.id || pageState !== "waiting") return;
    const unsub = onSnapshot(doc(db, "jobs", jobInfo.id), (snap) => {
      const data = snap.data();
      if (!data) return;
      if (data.status === "accepted") {
        setJobInfo((prev) =>
          prev
            ? { ...prev, status: "accepted", workerName: data.workerName, workerPhone: data.workerPhone }
            : prev
        );
        setPageState("accepted");
      }
    });
    return () => unsub();
  }, [jobInfo?.id, pageState]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trade || !address || !wage || !customerName || !isValidPhone(customerPhone)) return;
    setSubmitting(true);
    try {
      const gps = await getGps();
      const docRef = await addDoc(collection(db, "jobs"), {
        trade,
        address,
        wage: Number(wage),
        status: "pending",
        customerName,
        customerPhone,
        customerLat: gps?.lat ?? null,
        customerLng: gps?.lng ?? null,
        createdAt: serverTimestamp(),
      });
      setJobInfo({
        id: docRef.id,
        trade,
        address,
        wage: Number(wage),
        status: "pending",
        customerName,
        customerPhone,
        customerLat: gps?.lat ?? null,
        customerLng: gps?.lng ?? null,
      });
      setPageState("waiting");
    } catch (err) {
      console.error(err);
      alert("Failed to post job. Check your Firebase config.");
    } finally {
      setSubmitting(false);
    }
  };

  const cancelJob = useCallback(async () => {
    if (!jobInfo?.id) return;
    try {
      await deleteDoc(doc(db, "jobs", jobInfo.id));
    } catch (err) {
      console.error(err);
    }
    reset();
  }, [jobInfo?.id]);

  const reset = () => {
    setPageState("form");
    setTrade("");
    setAddress("");
    setWage("");
    setCustomerName("");
    setCustomerPhone("");
    setJobInfo(null);
    setGpsStatus("");
  };

  if (pageState === "waiting") {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-6 bg-gradient-to-br from-white to-yellow-50">
        <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-sm text-center">
          <Image src="/Dihadi.png" alt="Dihadi" width={120} height={40} className="mx-auto mb-6" priority />
          <div className="animate-pulse text-5xl mb-4">🔍</div>
          <h2 className="text-xl font-bold mb-2 text-gray-800">Waiting for a Worker</h2>
          <p className="text-gray-500 text-sm mb-2">
            {jobInfo?.trade} &middot; ₹{jobInfo?.wage}/day
          </p>
          <p className="text-gray-400 text-xs mb-6">
            We are notifying nearby workers. You will be notified as soon as someone accepts.
          </p>
          <div className="flex justify-center mb-6">
            <div className="w-7 h-7 border-[3px] border-yellow-500 border-t-transparent rounded-full animate-spin" />
          </div>
          <button
            onClick={cancelJob}
            className="w-full py-2.5 rounded-xl text-sm font-semibold border-2 border-black text-black hover:bg-gray-50 active:scale-95 transition-all"
          >
            Cancel Job
          </button>
        </div>
      </div>
    );
  }

  if (pageState === "accepted" && jobInfo) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-6 bg-gradient-to-br from-white to-yellow-50">
        <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-sm text-center">
          <Image src="/Dihadi.png" alt="Dihadi" width={120} height={40} className="mx-auto mb-6" priority />
          <div className="text-5xl mb-4">🤝</div>
          <h2 className="text-xl font-bold mb-1 text-gray-800">Worker Assigned!</h2>
          <p className="text-amber-600 text-sm font-semibold mb-5">on the way</p>
          <div className="bg-gray-50 rounded-xl p-4 mb-5 space-y-2 text-sm text-left">
            <div className="flex justify-between">
              <span className="text-gray-400">Worker</span>
              <span className="font-semibold text-gray-800">{jobInfo.workerName || "N/A"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Phone</span>
              <a href={`tel:${jobInfo.workerPhone}`} className="font-semibold text-yellow-600 underline">
                {jobInfo.workerPhone || "N/A"}
              </a>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Trade</span>
              <span className="font-semibold text-gray-800">{jobInfo.trade}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Wage</span>
              <span className="font-semibold text-gray-800">₹{jobInfo.wage}/day</span>
            </div>
          </div>
          <a
            href={`tel:${jobInfo.workerPhone}`}
            className="w-full block bg-gradient-to-r from-yellow-500 to-amber-600 text-white py-3 rounded-xl font-bold hover:scale-105 transition-transform mb-3"
          >
            Call Worker
          </a>
          <button
            onClick={reset}
            className="w-full py-3 rounded-xl font-semibold border-2 border-black text-black hover:bg-gray-50 active:scale-95 transition-all"
          >
            Post Another Job
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-gradient-to-br from-white to-yellow-50 p-4">
      <div className="max-w-sm w-full mx-auto">
        <div className="text-center mt-8 mb-6">
          <Image src="/Dihadi.png" alt="Dihadi" width={140} height={48} className="mx-auto" priority />
          <p className="text-gray-500 text-sm mt-1">
            Find daily wage workers near you
          </p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-xl p-6 space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Your Name
              </label>
              <input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Your name"
                className="w-full border border-gray-200 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Phone
              </label>
              <input
                type="tel"
                maxLength={10}
                pattern="[0-9]{10}"
                title="Enter a 10-digit phone number"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, ""))}
                placeholder="10-digit number"
                className="w-full border border-gray-200 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Select Trade
            </label>
            <div className="grid grid-cols-2 gap-2">
              {TRADES.map(({ name, icon }) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => setTrade(name)}
                  className={`py-3 px-4 rounded-xl text-sm font-medium border transition flex items-center justify-center gap-2 ${
                    trade === name
                      ? "bg-gradient-to-r from-yellow-500 to-amber-600 text-white border-transparent shadow-md"
                      : "bg-white text-gray-700 border-gray-200 hover:border-yellow-400 hover:shadow-sm"
                  }`}
                >
                  <span>{icon}</span>
                  {name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Work Address
            </label>
            <textarea
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Enter the job location..."
              rows={3}
              className="w-full border border-gray-200 rounded-xl p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Daily Wage (₹)
            </label>
            <input
              type="number"
              value={wage}
              onChange={(e) => setWage(e.target.value)}
              placeholder="e.g. 800"
              min={1}
              className="w-full border border-gray-200 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition"
              required
            />
          </div>

          {gpsStatus && (
            <p className="text-xs text-gray-400 text-center">{gpsStatus}</p>
          )}

          <button
            type="submit"
            disabled={
              submitting ||
              !trade ||
              !address ||
              !wage ||
              !customerName ||
              !isValidPhone(customerPhone)
            }
            className="w-full bg-gradient-to-r from-yellow-500 to-amber-600 text-white py-3.5 rounded-xl font-bold text-base hover:scale-105 transition-transform disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 shadow-lg"
          >
            {submitting ? "Posting..." : "Post Job"}
          </button>
        </form>

        <div className="mt-8 mb-10">
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center">
              <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-2">
                <svg className="w-5 h-5 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
              </div>
              <p className="text-xs font-semibold text-gray-700">Verified Workers</p>
            </div>
            <div className="text-center">
              <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-2">
                <svg className="w-5 h-5 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
              </div>
              <p className="text-xs font-semibold text-gray-700">Instant Booking</p>
            </div>
            <div className="text-center">
              <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-2">
                <svg className="w-5 h-5 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              </div>
              <p className="text-xs font-semibold text-gray-700">Transparent Wages</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
