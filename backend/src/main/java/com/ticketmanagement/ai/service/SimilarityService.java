package com.ticketmanagement.ai.service;

import com.ticketmanagement.ai.dto.AnalysisResult;

import java.util.List;

public interface SimilarityService {

    AnalysisResult findBestMatch(List<Double> ticketEmbedding);

}