package com.library; import jakarta.persistence.*;import java.time.LocalDate;
@Entity @Table(name="loans") public class Loan {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
 @ManyToOne(optional=false) public Book book; @ManyToOne(optional=false) public Member member;
 public LocalDate issueDate; public LocalDate dueDate; public LocalDate returnDate;
 @Enumerated(EnumType.STRING) public Status status=Status.ISSUED; public double fineAmount=0; public double paidAmount=0;
 public enum Status{ISSUED,RETURNED} public Loan(){}
}
