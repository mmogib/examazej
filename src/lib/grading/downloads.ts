/**
 * Download file names configuration
 * Edit DOWNLOAD_FILENAMES below to customize file names
 */

export interface DownloadConfig {
  crossVersionAnalysis: {
    masterQuestionStats: string;
    examVersionStats: string;
    distractorAnalysis: string;
  };
  reGrading: {
    examDataRevised: string;
    studentResults: string;
  };
  templates: {
    examDataTemplate: string;
    itemAnalysisNormal: string;
    itemAnalysisWithPermutation: string;
    itemAnalysisWide: string;
  };
  externalLinks: {
    shufflerTool: string;
  };
}

export const DOWNLOAD_FILENAMES: DownloadConfig = {
  crossVersionAnalysis: {
    masterQuestionStats: "master-question-statistics.xlsx",
    examVersionStats: "exam-version-statistics.xlsx",
    distractorAnalysis: "distractor-analysis.xlsx"
  },
  reGrading: {
    examDataRevised: "exam-data-regraded.xlsx",
    studentResults: "student-grades.xlsx"
  },
  templates: {
    examDataTemplate: "exam-data-template.xlsx",
    itemAnalysisNormal: "item-analysis-normal-template.csv",
    itemAnalysisWithPermutation: "item-analysis-with-permutation-template.csv",
    itemAnalysisWide: "item-analysis-wide-template.csv"
  },
  externalLinks: {
    shufflerTool: "https://shuffler.mshahrani.website"
  }
};
