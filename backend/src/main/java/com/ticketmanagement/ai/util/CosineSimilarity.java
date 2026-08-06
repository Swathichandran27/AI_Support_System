package com.ticketmanagement.ai.util;

import java.util.List;

public class CosineSimilarity {

    public static double calculate(List<Double> v1, List<Double> v2) {

        double dotProduct = 0;
        double normA = 0;
        double normB = 0;

        for (int i = 0; i < v1.size(); i++) {
            dotProduct += v1.get(i) * v2.get(i);
            normA += Math.pow(v1.get(i), 2);
            normB += Math.pow(v2.get(i), 2);
        }

        if (normA == 0 || normB == 0) {
            return 0;
        }

        return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
    }
}