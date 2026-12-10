package com.library; import jakarta.persistence.*;import java.time.LocalDateTime;
@Entity @Table(name="payments") public class Payment {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
 @ManyToOne(optional=false) public Loan loan; public double amount; public String method; public String referenceNote; public LocalDateTime paidAt=LocalDateTime.now(); public Payment(){}
}
