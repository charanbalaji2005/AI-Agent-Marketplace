"use client";

import { motion } from "framer-motion";
import { Zap } from "lucide-react";

export default function Loading() {
  return (
    <div className="min-h-screen bg-gray-50/50 flex flex-col items-center justify-center relative overflow-hidden">
      {/* Background glowing decorations */}
      <div className="absolute top-1/4 left-1/4 w-[300px] h-[300px] bg-purple-100/60 rounded-full blur-3xl" />
      <div className="absolute bottom-1/4 right-1/4 w-[350px] h-[350px] bg-indigo-100/40 rounded-full blur-3xl" />

      {/* Loading Container */}
      <div className="flex flex-col items-center gap-6 relative z-10 text-center px-6">
        
        {/* Animated Glowing Ring & Logo */}
        <div className="relative">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
            className="w-20 h-20 rounded-full border-4 border-purple-100 border-t-purple-600 shadow-lg shadow-purple-100"
          />
          <div className="absolute inset-0 flex items-center justify-center">
            <motion.div
              animate={{
                scale: [0.9, 1.08, 0.9],
                rotate: [0, 6, -6, 0]
              }}
              transition={{
                repeat: Infinity,
                duration: 2.5,
                ease: "easeInOut"
              }}
              className="w-12 h-12 rounded-full overflow-hidden border border-purple-200 bg-yellow-400 shadow-inner flex items-center justify-center cursor-wait"
            >
              <img src="/landing_ape.png" alt="Ape" className="w-full h-auto aspect-square object-cover" />
            </motion.div>
          </div>
        </div>

        {/* Text descriptions */}
        <div>
          <motion.h2
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="text-lg font-black text-gray-900 tracking-tight"
          >
            Compiling & Loading
          </motion.h2>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.6 }}
            transition={{ delay: 0.2, duration: 0.4 }}
            className="text-xs text-gray-500 font-bold uppercase tracking-wider mt-1.5"
          >
            AgentBazaar Testnet
          </motion.p>
        </div>

        {/* Custom dot indicator */}
        <div className="flex items-center gap-1.5 mt-2">
          {[0, 1, 2].map((idx) => (
            <motion.div
              key={idx}
              animate={{
                scale: [1, 1.5, 1],
                opacity: [0.3, 1, 0.3],
              }}
              transition={{
                repeat: Infinity,
                duration: 0.9,
                delay: idx * 0.15,
                ease: "easeInOut",
              }}
              className="w-2 h-2 rounded-full bg-purple-600"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
