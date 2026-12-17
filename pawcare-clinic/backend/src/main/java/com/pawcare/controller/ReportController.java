package com.pawcare.controller;

import com.pawcare.service.StayService;
import java.util.Map;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/reports")
public class ReportController {
  private final StayService stayService;

  public ReportController(StayService stayService) {
    this.stayService = stayService;
  }

  @GetMapping("/daily")
  public Map<String, Object> dailyReport(@RequestParam(required = false) String date) {
    return stayService.getDailyReport(date);
  }
}
