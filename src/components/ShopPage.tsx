import React from 'react';
import { HalcySiteContent } from '../data/halcySiteStore';
import { PageView } from '../types/navigation';
import { CatalogSection } from './CatalogSection';

interface ShopPageProps {
  content: HalcySiteContent;
  editMode: boolean;
  onUpdateContent: (updater: (prev: HalcySiteContent) => HalcySiteContent) => void;
  route: Extract<PageView, { name: 'shop' }>;
  onNavigate: (route: PageView) => void;
}

export const ShopPage: React.FC<ShopPageProps> = ({
  content,
  editMode,
  onUpdateContent,
  route,
  onNavigate,
}) => {
  return (
    <CatalogSection
      content={content}
      editMode={editMode}
      onUpdateContent={onUpdateContent}
      onNavigate={onNavigate}
      initialGender={route.gender || 'All'}
      initialCategory={route.category || 'All'}
      initialColour={route.colour || 'all'}
      initialOnlyBestsellers={Boolean(route.onlyBestsellers)}
      syncToken={route}
    />
  );
};
