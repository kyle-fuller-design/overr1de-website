/** Minimal HighLevel shapes used by read-only discovery. */

export type GhlCustomField = {
  id?: string;
  name?: string;
  fieldKey?: string;
  dataType?: string;
  model?: string;
  position?: number;
  picklistOptions?: string[];
  parentId?: string;
  folderId?: string;
  documentType?: string;
  locationId?: string;
  [key: string]: unknown;
};

export type GhlPipelineStage = {
  id?: string;
  name?: string;
  position?: number;
  showInFunnel?: boolean;
  showInPieChart?: boolean;
};

export type GhlPipeline = {
  id?: string;
  name?: string;
  locationId?: string;
  stages?: GhlPipelineStage[];
};

export type GhlDiscoveryReport = {
  fetchedAt: string;
  mode: 'read-only';
  location: {
    idConfigured: boolean;
    idLength: number;
  };
  pipelines: Array<{
    id: string;
    name: string;
    matchExpected: boolean;
    stages: Array<{
      id: string;
      name: string;
      matchExpected: boolean;
    }>;
  }>;
  contactCustomFields: Array<{
    id: string;
    name: string;
    fieldKey: string;
    dataType: string;
    parentId: string | null;
    picklistOptions: string[];
    likelyFolder: boolean;
  }>;
  opportunityCustomFields: Array<{
    id: string;
    name: string;
    fieldKey: string;
    dataType: string;
    parentId: string | null;
    picklistOptions: string[];
    likelyFolder: boolean;
  }>;
  folderCandidates: Array<{
    id: string;
    name: string;
    source: 'contact' | 'opportunity';
    matchExpected: boolean;
  }>;
  notes: string[];
};
