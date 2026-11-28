import type { AuditInput } from "@/lib/types";

export type SampleChoice = {
  id: string;
  description: string;
  input: AuditInput;
};

export const SAMPLE_CHOICES: SampleChoice[] = [
  {
    id: "harbor-pine-hvac",
    description: "Fictional HVAC shop in Irvine. Prepared as a weak result.",
    input: {
      businessName: "Harbor & Pine HVAC",
      city: "Irvine, CA",
      category: "HVAC",
      websiteUrl: "https://harborpinehvac.example",
      email: "owner@harborpinehvac.example",
      googleBusinessUrl: "https://maps.google.com/?cid=1000000000000000001",
      yelpUrl: "https://www.yelp.com/biz/harbor-and-pine-hvac-irvine-example",
      sampleId: "harbor-pine-hvac",
    },
  },
  {
    id: "mesa-bright-dental",
    description: "Fictional dentist in Scottsdale. Prepared as a strong result.",
    input: {
      businessName: "Mesa Bright Dental",
      city: "Scottsdale, AZ",
      category: "dentist",
      websiteUrl: "https://mesabrightdental.example",
      email: "hello@mesabrightdental.example",
      googleBusinessUrl: "https://maps.google.com/?cid=1000000000000000002",
      yelpUrl: "https://www.yelp.com/biz/mesa-bright-dental-scottsdale-example",
      sampleId: "mesa-bright-dental",
    },
  },
  {
    id: "northline-family-law",
    description: "Fictional family-law firm in Austin. Prepared as a mixed result.",
    input: {
      businessName: "Northline Family Law",
      city: "Austin, TX",
      category: "family law attorney",
      websiteUrl: "https://northlinefamilylaw.example",
      email: "office@northlinefamilylaw.example",
      googleBusinessUrl: "https://maps.google.com/?cid=1000000000000000003",
      sampleId: "northline-family-law",
    },
  },
];
