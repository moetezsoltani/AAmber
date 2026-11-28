import React from 'react';
import { 
  Cpu, Keyboard, MousePointer, Headphones, HardDrive, Wifi, 
  Gamepad2, Camera, BatteryCharging, Smartphone, Printer, ChevronRight,
  Tv, Speaker, Zap, Layers, Compass, Shield, Activity, Package, Settings, Radio
} from 'lucide-react';
import { CategorySetting } from '../types';
import { translations } from '../data/translations';

const ICON_MAP: Record<string, any> = {
  Cpu, Keyboard, MousePointer, Headphones, HardDrive, Wifi, 
  Gamepad2, Camera, BatteryCharging, Smartphone, Printer,
  Tv, Speaker, Zap, Layers, Compass, Shield, Activity, Package, Settings, Radio
};

interface CategoriesProps {
  selectedCategory: string;
  setSelectedCategory: (cat: string) => void;
  categoriesList: CategorySetting[];
  title?: string;
  subtitle?: string;
  language?: 'en' | 'ar';
}

export default function Categories({ 
  selectedCategory, 
  setSelectedCategory, 
  categoriesList = [], 
  title = 'Explore Tech Categories', 
  subtitle = 'Select a category to view high-performance parts and hardware matches.',
  language = 'en'
}: CategoriesProps) {
  const t = translations[language];

  return (
    <div className="w-full py-8 bg-white dark:bg-[#060b08] transition-colors duration-300" id="categories-section">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-4">
          <div className="text-left">
            <h2 className="text-2xl font-bold font-sans tracking-tight text-gray-900 dark:text-[#F8FAFC]">
              {title}
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {subtitle}
            </p>
          </div>
          {selectedCategory !== 'All' && (
            <button
              onClick={() => setSelectedCategory('All')}
              className="text-xs font-semibold px-4 py-2 rounded-full bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/50 text-blue-600 dark:text-cyan-400 hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-all cursor-pointer"
              id="clear-filter-btn"
            >
              {t.clearFilter}
            </button>
          )}
        </div>

        {/* Scrollable grid of gorgeous category pill cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4" id="categories-grid">
          {/* Default ALL Category Card */}
          <div
            onClick={() => setSelectedCategory('All')}
            className={`cursor-pointer group flex flex-col p-4 rounded-2xl border transition-all duration-300 relative overflow-hidden ${
              selectedCategory === 'All'
                ? 'bg-gradient-to-br from-[#0e1712] to-[#1F2937] border-blue-500 text-white shadow-lg dark:shadow-blue-500/10'
                : 'bg-[#0e1712]/5 dark:bg-[#0e1712]/80 border-gray-200 dark:border-gray-800/80 hover:border-blue-500/50 dark:hover:border-cyan-400/50 text-gray-800 dark:text-gray-300'
            }`}
            id="cat-card-all"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 rounded-xl bg-blue-500/10 text-blue-500 dark:text-cyan-400">
                <Cpu className="h-5 w-5" />
              </div>
              <ChevronRight className="h-4 w-4 text-gray-400 group-hover:translate-x-1 transition-transform" />
            </div>
            <div className="text-left">
              <h3 className="font-sans font-bold text-sm tracking-tight">
                {language === 'ar' ? 'كل الفئات' : 'Show All'}
              </h3>
              <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5">
                {language === 'ar' ? 'استكشف المتجر بالكامل' : 'Explore entire store'}
              </p>
            </div>
          </div>

          {categoriesList.map((cat) => {
            const Icon = ICON_MAP[cat.iconName] || Package;
            const isSelected = selectedCategory === cat.name;
            const translatedName = t.categories?.[cat.name] || cat.name;
            return (
              <div
                key={cat.name}
                onClick={() => setSelectedCategory(cat.name)}
                className={`cursor-pointer group flex flex-col p-4 rounded-2xl border transition-all duration-300 relative overflow-hidden ${
                  isSelected
                    ? 'bg-gradient-to-br from-[#0e1712] to-[#1F2937] border-blue-500 text-white shadow-lg dark:shadow-blue-500/10'
                    : 'bg-white dark:bg-[#0e1712] border-gray-200 dark:border-gray-800/80 hover:border-blue-500/50 dark:hover:border-cyan-400/50 text-gray-800 dark:text-[#F8FAFC]'
                }`}
                id={`cat-card-${cat.name.replace(/\s+/g, '-').toLowerCase()}`}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className={`p-2 rounded-xl bg-gradient-to-br ${cat.color} bg-opacity-10 text-white shadow-sm`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <ChevronRight className="h-4 w-4 text-gray-400 group-hover:translate-x-1 transition-transform" />
                </div>
                <div className="text-left">
                  <h3 className="font-sans font-bold text-xs sm:text-sm tracking-tight leading-snug">
                    {translatedName}
                  </h3>
                  <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5 font-mono">
                    {language === 'ar' ? 'قطع ممتازة' : 'Premium Gear'}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
