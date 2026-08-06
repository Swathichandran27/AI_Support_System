package com.ticketmanagement.ai.service.impl;

import com.ticketmanagement.ai.service.EmbeddingService;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class EmbeddingServiceImpl implements EmbeddingService {

    @Override
    public List<Double> generateEmbedding(String text) {

        // TODO:
        // Call Python FastAPI service
        // Receive embedding vector
        // Return List<Double>

        throw new UnsupportedOperationException(
                "Embedding generation not implemented yet.");
    }
}