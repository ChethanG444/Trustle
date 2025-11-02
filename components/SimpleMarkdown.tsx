import React from 'react';
import { BriefcaseIcon, ListBulletIcon, ShieldExclamationIcon, LightBulbIcon, GaugeIcon } from './icons/ReportIcons';

const SECTION_ICONS: { [key: string]: React.ElementType } = {
  'Executive Summary': BriefcaseIcon,
  'Key Findings': ListBulletIcon,
  'Identified Risks': ShieldExclamationIcon,
  'Opportunities': LightBulbIcon,
  'Overall Confidence Score': GaugeIcon,
  'Comparative Summary': BriefcaseIcon,
  'Key Similarities & Differences': ListBulletIcon,
  'Evolving Trends': GaugeIcon,
  'Synthesized Conclusion': ShieldExclamationIcon,
  'Source Credibility Report': BriefcaseIcon
};

const SimpleMarkdown: React.FC<{ content: string }> = ({ content }) => {
    const parseInline = (text: string): (string | React.ReactElement)[] => {
        const parts = text.split(/(\*\*.*?\*\*)/g);
        return parts.filter(part => part).map((part, i) => {
            if (part.startsWith('**') && part.endsWith('**')) {
                return <strong key={i} className="text-brand-text-primary">{part.slice(2, -2)}</strong>;
            }
            return part;
        });
    };

    const lines = content.split('\n');
    const elements: React.ReactElement[] = [];
    let listItems: string[] = [];
    let inList = false;

    const flushList = () => {
        if (listItems.length > 0) {
            elements.push(
                <ul key={`list-${elements.length}`} className="space-y-2 list-disc pl-5 my-3">
                    {listItems.map((item, itemIndex) => (
                        <li key={itemIndex}>{parseInline(item)}</li>
                    ))}
                </ul>
            );
        }
        listItems = [];
        inList = false;
    };

    lines.forEach(line => {
        if (line.trim().startsWith('* ')) {
            listItems.push(line.trim().substring(2));
            inList = true;
        } else if (inList && line.trim() === '') {
            // It's a blank line within a list, so we just continue without flushing.
            // This preserves the list across blank lines.
            return;
        } else {
            flushList();
            
            if (line.startsWith('## ')) {
                const headerText = line.substring(3).trim();
                const Icon = SECTION_ICONS[headerText];
                elements.push(
                    <h2 key={`h2-${elements.length}`} className="text-2xl font-bold mt-6 mb-3 border-b-2 border-brand-border pb-2 text-brand-accent flex items-center gap-3 font-mono">
                        {Icon && <Icon className="w-6 h-6" />}
                        <span>{headerText}</span>
                    </h2>
                );
            } else if (line.startsWith('### ')) {
                elements.push(<h3 key={`h3-${elements.length}`} className="text-xl font-semibold mt-4 mb-2 text-brand-accent font-mono">{line.substring(4)}</h3>);
            } else if (line.trim() !== '') {
                elements.push(<p key={`p-${elements.length}`} className="mb-3">{parseInline(line)}</p>);
            }
        }
    });

    flushList();

    return <div className="font-body text-brand-text-secondary leading-relaxed">{elements}</div>;
};

export default SimpleMarkdown;
