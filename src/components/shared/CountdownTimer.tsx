"use client";

import { useEffect, useState } from "react";

interface CountdownTimerProps {
  expiryTime: string | Date;
  onExpire?: () => void;
  className?: string;
}

export function CountdownTimer({ expiryTime, onExpire, className = "" }: CountdownTimerProps) {
  const [timeLeft, setTimeLeft] = useState<string>("");
  const [isExpired, setIsExpired] = useState<boolean>(false);

  useEffect(() => {
    const calculateTimeLeft = () => {
      const difference = new Date(expiryTime).getTime() - Date.now();
      
      if (difference <= 0) {
        setIsExpired(true);
        setTimeLeft("00:00:00");
        if (onExpire) onExpire();
        return;
      }

      const hours = Math.floor(difference / (1000 * 60 * 60));
      const minutes = Math.floor((difference / 1000 / 60) % 60);
      const seconds = Math.floor((difference / 1000) % 60);

      const formatted = [
        hours.toString().padStart(2, "0"),
        minutes.toString().padStart(2, "0"),
        seconds.toString().padStart(2, "0")
      ].join(":");

      setTimeLeft(formatted);
    };

    calculateTimeLeft();
    const interval = setInterval(calculateTimeLeft, 1000);

    return () => clearInterval(interval);
  }, [expiryTime]);

  if (isExpired) {
    return (
      <span className={`text-red-500 font-extrabold flex items-center gap-1.5 text-xs ${className}`}>
        <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
        Expired
      </span>
    );
  }

  return (
    <span className={`text-green-600 font-mono font-extrabold flex items-center gap-1.5 text-xs ${className}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
      {timeLeft}
    </span>
  );
}
