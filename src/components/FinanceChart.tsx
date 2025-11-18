"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
} from "recharts";

interface ClassData {
  name: string;
  className: string;
  grade: number;
  boys: number;
  girls: number;
  total: number;
  capacity: number;
  utilization: number;
}

interface ClassSummary {
  totalStudents: number;
  totalBoys: number;
  totalGirls: number;
  totalClasses: number;
  totalCapacity: number;
  averageUtilization: number;
  genderRatio: string;
}

const ClassOverviewChart = () => {
  const [data, setData] = useState<ClassData[]>([]);
  const [summary, setSummary] = useState<ClassSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchClassData = async () => {
      try {
        setLoading(true);
        const response = await fetch('/api/dashboard/finance');
        const result = await response.json();
        
        if (result.classData) {
          setData(result.classData);
          setSummary(result.summary);
        }
      } catch (error) {
        console.error("Error fetching class overview data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchClassData();
  }, []);

  if (loading) {
    return (
      <div className="bg-white rounded-xl w-full h-full p-4 flex items-center justify-center">
        <p className="text-gray-500">Loading class overview...</p>
      </div>
    );
  }
  return (
    <div className="bg-white rounded-xl w-full h-full p-4">
      <div className="flex justify-between items-center mb-2">
        <div>
          <h1 className="text-lg font-semibold">Class Overview - Student Distribution</h1>
          {summary && (
            <div className="flex gap-4 mt-2 text-xs flex-wrap">
              <span className="text-blue-600 font-medium">
                 Total: {summary.totalStudents} students
              </span>
              <span className="text-blue-500">
                👦 Boys: {summary.totalBoys}
              </span>
              <span className="text-pink-500">
                👧 Girls: {summary.totalGirls}
              </span>
              <span className="text-purple-600">
                 Classes: {summary.totalClasses}
              </span>
              <span className={summary.averageUtilization >= 80 ? "text-orange-600" : "text-green-600"}>
                 Avg Capacity: {summary.averageUtilization}%
              </span>
            </div>
          )}
        </div>
        <Image src="/moreDark.png" alt="" width={20} height={20} />
      </div>
      <ResponsiveContainer width="100%" height="85%">
        <BarChart
          width={500}
          height={300}
          data={data}
          margin={{
            top: 5,
            right: 30,
            left: 20,
            bottom: 5,
          }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#ddd" />
          <XAxis
            dataKey="name"
            axisLine={false}
            tick={{ fill: "#d1d5db" }}
            tickLine={false}
            tickMargin={10}
          />
          <YAxis 
            axisLine={false} 
            tick={{ fill: "#d1d5db" }} 
            tickLine={false} 
            tickMargin={20}
            label={{ value: 'Number of Students', angle: -90, position: 'insideLeft', fill: '#9ca3af' }}
          />
          <Tooltip 
            contentStyle={{ 
              backgroundColor: '#fff', 
              border: '1px solid #e5e7eb',
              borderRadius: '8px',
              padding: '10px'
            }}
            formatter={(value: number, name: string) => {
              if (name === 'boys') return [value, '👦 Boys'];
              if (name === 'girls') return [value, '👧 Girls'];
              if (name === 'total') return [value, ' Total'];
              return [value, name];
            }}
            labelFormatter={(label) => `Class: ${label}`}
          />
          <Legend
            align="center"
            verticalAlign="top"
            wrapperStyle={{ paddingTop: "10px", paddingBottom: "20px" }}
            formatter={(value) => {
              if (value === 'boys') return '👦 Boys';
              if (value === 'girls') return '👧 Girls';
              if (value === 'total') return ' Total Students';
              return value;
            }}
          />
          <Bar
            dataKey="boys"
            fill="#C3EBFA"  // Light Blue - matches CountChart & AttendanceChart
            radius={[8, 8, 0, 0]}
          />
          <Bar
            dataKey="girls"
            fill="#FAE27C"  // Yellow - matches CountChart & AttendanceChart
            radius={[8, 8, 0, 0]}
          />
          <Bar
            dataKey="total"
            fill="#CFCEFF"  // Light Purple - complementary color
            radius={[8, 8, 0, 0]}
            opacity={0.6}   // 60% opacity
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default ClassOverviewChart;
