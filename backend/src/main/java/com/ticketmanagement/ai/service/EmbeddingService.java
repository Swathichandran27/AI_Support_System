package com.ticketmanagement.ai.service;

import java.util.List;

public interface EmbeddingService {

    /**
     * Generates embedding for the given text.
     *
     * @param text Ticket title + description
     * @return Embedding vector
     */
    List<Double> generateEmbedding(String text);

}