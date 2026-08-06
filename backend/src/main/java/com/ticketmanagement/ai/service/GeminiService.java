package com.ticketmanagement.ai.service;

import com.ticketmanagement.ai.dto.AnalysisResult;

public interface GeminiService {
     AnalysisResult analyzeTicket(String title, String description);
}
