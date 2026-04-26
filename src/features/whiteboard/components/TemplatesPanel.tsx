"use client";

import { useState } from "react";
import { Layout, X } from "lucide-react";
import { templates, applyTemplate, type Template } from "../templates";

interface TemplatesPanelProps {
  userId: string;
  onApplyTemplate: (objects: any[]) => void;
}

export function TemplatesPanel({ userId, onApplyTemplate }: TemplatesPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<Template["category"] | "all">("all");

  const filteredTemplates =
    selectedCategory === "all"
      ? templates
      : templates.filter((t) => t.category === selectedCategory);

  const handleApplyTemplate = (template: Template) => {
    const objects = applyTemplate(template, userId);
    onApplyTemplate(objects);
    setIsOpen(false);
  };

  const categories = [
    { id: "all" as const, label: "すべて" },
    { id: "flowchart" as const, label: "フローチャート" },
    { id: "mindmap" as const, label: "マインドマップ" },
    { id: "wireframe" as const, label: "ワイヤーフレーム" },
    { id: "diagram" as const, label: "図表" },
  ];

  return (
    <>
      {/* トグルボタン */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 hover:bg-gray-100 rounded"
        title="テンプレート"
      >
        <Layout size={20} />
      </button>

      {/* モーダル */}
      {isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[80vh] overflow-hidden flex flex-col">
            <div className="p-4 border-b flex justify-between items-center">
              <h2 className="text-xl font-bold">テンプレートを選択</h2>
              <button
                onClick={() => setIsOpen(false)}
                className="p-2 hover:bg-gray-100 rounded"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex gap-2 p-4 border-b overflow-x-auto">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-4 py-2 rounded whitespace-nowrap ${
                    selectedCategory === cat.id
                      ? "bg-blue-600 text-white"
                      : "bg-gray-100 hover:bg-gray-200"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredTemplates.map((template) => (
                  <div
                    key={template.id}
                    className="border rounded-lg p-4 hover:shadow-lg transition-shadow cursor-pointer"
                    onClick={() => handleApplyTemplate(template)}
                  >
                    <div className="aspect-video bg-gray-100 rounded mb-3 flex items-center justify-center">
                      <Layout size={48} className="text-gray-400" />
                    </div>
                    <h3 className="font-semibold mb-1">{template.name}</h3>
                    <p className="text-sm text-gray-600">{template.description}</p>
                  </div>
                ))}
              </div>

              {filteredTemplates.length === 0 && (
                <div className="text-center text-gray-500 py-12">
                  このカテゴリにはテンプレートがありません
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
