package com.ticketmanagement.ai.dto;

public class AnalysisResult {

    private String category;
    private String priority;
    private String supportTeam;
    private String resolution;
    private double similarityScore;
    private boolean fromKnowledgeBase;

    public AnalysisResult() {
    }

    public AnalysisResult(String category,
                          String priority,
                          String supportTeam,
                          String resolution,
                          double similarityScore,
                          boolean fromKnowledgeBase) {

        this.category = category;
        this.priority = priority;
        this.supportTeam = supportTeam;
        this.resolution = resolution;
        this.similarityScore = similarityScore;
        this.fromKnowledgeBase = fromKnowledgeBase;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public String getPriority() {
        return priority;
    }

    public void setPriority(String priority) {
        this.priority = priority;
    }

    public String getSupportTeam() {
        return supportTeam;
    }

    public void setSupportTeam(String supportTeam) {
        this.supportTeam = supportTeam;
    }

    public String getResolution() {
        return resolution;
    }

    public void setResolution(String resolution) {
        this.resolution = resolution;
    }

    public double getSimilarityScore() {
        return similarityScore;
    }

    public void setSimilarityScore(double similarityScore) {
        this.similarityScore = similarityScore;
    }

    public boolean isFromKnowledgeBase() {
        return fromKnowledgeBase;
    }

    public void setFromKnowledgeBase(boolean fromKnowledgeBase) {
        this.fromKnowledgeBase = fromKnowledgeBase;
    }
}