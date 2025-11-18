"use client";
import Image from "next/image";
import { PieChart, Pie, ResponsiveContainer } from "recharts";

const Performance = ({
  score,
  title = "Performance",
  subtitle,
}: {
  score: number; // 0 - 100
  title?: string;
  subtitle?: string;
}) => {
  const safeScore = Math.max(0, Math.min(100, Math.round(score)));
  const data = [
    { name: "Score", value: safeScore, fill: "#C3EBFA" },
    { name: "Remaining", value: 100 - safeScore, fill: "#FAE27C" },
  ];

  return (
    <div className="bg-white p-4 rounded-md h-80 relative">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">{title}</h1>
        <Image src="/moreDark.png" alt="" width={16} height={16} />
      </div>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            dataKey="value"
            startAngle={180}
            endAngle={0}
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={70}
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center">
        <h1 className="text-3xl font-bold">{safeScore}</h1>
        {subtitle && <p className="text-xs text-gray-300">{subtitle}</p>}
      </div>
    </div>
  );
};

export default Performance;
