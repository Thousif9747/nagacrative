'use client';
import {useLanguage} from './language-provider';
export type ContentTranslations=Partial<Record<'en'|'kn'|'te'|'hi'|'ta',Partial<Record<'title'|'description'|'caption'|'cta'|'category',string>>>>;
export function ContentText({fallback,translations,field='title'}:{fallback:string;translations?:ContentTranslations;field?:'title'|'description'|'caption'|'cta'|'category'}){const {lang}=useLanguage();return <>{translations?.[lang]?.[field]?.trim()||fallback}</>;}
